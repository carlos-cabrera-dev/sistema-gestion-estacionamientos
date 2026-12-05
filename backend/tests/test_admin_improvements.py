from datetime import datetime, timedelta, timezone
from decimal import Decimal
from types import SimpleNamespace
from fastapi.testclient import TestClient
from sqlalchemy import select
from backend.app.main import app
from backend.app.models import Tarifa, Usuario
from backend.app.routers.exits import _quote


def headers(client, username='demo_admin'):
    r = client.post('/auth/login', json={'username': username, 'password': 'Demo123!'})
    assert r.status_code == 200
    return {'Authorization': 'Bearer ' + r.json()['access_token']}


def test_edit_versions_preserve_history_and_only_two_current_tariffs(isolated_db):
    with TestClient(app) as c:
        auth = headers(c)
        rows = c.get('/tariffs', headers=auth).json()
        assert len(rows) == 2
        assert {t['tamano'] for t in rows} == {'MEDIANO', 'GRANDE'}
        old = next(t for t in rows if t['tamano'] == 'MEDIANO')
        result = c.patch('/tariffs/' + str(old['id_tarifa']), headers=auth, json={'valor_base': '0.20', 'fraccion_minutos': 15})
        assert result.status_code == 200, result.text
        assert result.json()['id_tarifa'] != old['id_tarifa']
        original = isolated_db.get(Tarifa, old['id_tarifa'])
        assert original.valor_base == Decimal(old['valor_base'])
        assert not original.activa
        current = c.get('/tariffs', headers=auth).json()
        assert len(current) == 2
        assert next(t for t in current if t['tamano'] == 'MEDIANO')['valor_base'] == '0.20'
        inconsistent = c.patch('/tariffs/' + str(result.json()['id_tarifa']), headers=auth, json={'valor_base': '0.50'})
        assert inconsistent.status_code == 422
        stale = c.patch('/tariffs/' + str(old['id_tarifa']), headers=auth, json={'valor_base': '0.50'})
        assert stale.status_code == 409
        invalid = c.patch('/tariffs/' + str(result.json()['id_tarifa']), headers=auth, json={'valor_base': 0})
        assert invalid.status_code == 422


def test_user_blocking_and_self_lockout(isolated_db):
    with TestClient(app) as c:
        auth = headers(c)
        user = isolated_db.scalar(select(Usuario).where(Usuario.username == 'demo_supervisor'))
        assert c.patch(f'/users/{user.id_usuario}', headers=auth, json={'estado':'BLOQUEADO'}).status_code == 200
        assert c.post('/auth/login', json={'username':'demo_supervisor','password':'Demo123!'}).status_code == 401
        me = c.get('/auth/me', headers=auth).json()
        assert c.patch('/users/' + str(me['id_usuario']), headers=auth, json={'estado':'BLOQUEADO'}).status_code == 409


def test_reports_period_and_presentation_payload(isolated_db):
    with TestClient(app) as c:
        auth = headers(c)
        for name in ['revenue','occupancy','movements']:
            assert c.get(f'/reports/{name}?desde=2026-12-06&hasta=2026-12-05', headers=auth).status_code == 422
            r = c.get(f'/reports/{name}?desde=2026-12-05&hasta=2026-12-05', headers=auth)
            assert r.status_code == 200, r.text
        revenue = c.get('/reports/revenue?desde=2026-12-05&hasta=2026-12-05', headers=auth).json()
        assert sum(r['cantidad'] for r in revenue['por_medio']) == revenue['cantidad_cobros']
        occupancy = c.get('/reports/occupancy?desde=2026-12-05&hasta=2026-12-05', headers=auth).json()
        assert sum(occupancy['actual'].values()) == occupancy['total_espacios']
        cashier = headers(c, 'demo_cajero')
        assert c.get('/reports/revenue?desde=2026-12-05&hasta=2026-12-05', headers=cashier).status_code == 403


def test_fraction_boundary_uses_seconds():
    entered = datetime(2026,12,5,tzinfo=timezone.utc)
    stay = SimpleNamespace(id_estadia=1,codigo_ticket='TEST',fecha_hora_ingreso=entered)
    tariff = SimpleNamespace(valor_base=Decimal('0.30'),fraccion_minutos=15,tolerancia_minutos=0)
    assert _quote(stay,tariff,entered + timedelta(minutes=15)).monto == Decimal('0.30')
    assert _quote(stay,tariff,entered + timedelta(minutes=15,seconds=1)).monto == Decimal('0.60')
