from datetime import datetime, timedelta, timezone
from decimal import Decimal
from types import SimpleNamespace

import pytest
from backend.app.routers.exits import _quote


@pytest.mark.parametrize('minutes, amount', [(0, '0.25'), (1, '0.25'), (15, '0.25'), (16, '0.50'), (30, '0.50'), (45, '0.75'), (60, '1.00'), (61, '1.25')])
@pytest.mark.parametrize('base', ['0.25', '0.30'])
def test_standard_tariff(minutes, amount, base):
    entered = datetime(2026, 12, 5, tzinfo=timezone.utc)
    stay = SimpleNamespace(id_estadia=1, codigo_ticket='TEST', fecha_hora_ingreso=entered)
    tariff = SimpleNamespace(valor_base=Decimal(base), fraccion_minutos=15, tolerancia_minutos=0)
    assert _quote(stay, tariff, entered + timedelta(minutes=minutes)).monto == Decimal(amount) / Decimal('0.25') * Decimal(base)
