import pytest
from pydantic import ValidationError
from backend.app.schemas import EntryRequest, ExitRequest


@pytest.mark.parametrize('plate', ['ABC123', 'AB1234', 'ABCD1234', '123ABCD', 'ABC12345', 'ABC--1234'])
def test_invalid_plate(plate):
    with pytest.raises(ValidationError):
        ExitRequest(placa=plate)
    with pytest.raises(ValidationError):
        EntryRequest(placa=plate, tipo_vehiculo='AUTOMOVIL', tamano='MEDIANO', id_espacio=1, id_tarifa=1)


@pytest.mark.parametrize('plate', ['ABC1234', 'ABC-1234', ' abc-1234 '])
def test_plate_normalization(plate):
    assert ExitRequest(placa=plate).placa == 'ABC1234'
