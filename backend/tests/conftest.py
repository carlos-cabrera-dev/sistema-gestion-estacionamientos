import pytest
from sqlalchemy.orm import Session
from backend.app.database import engine, get_db
from backend.app.main import app


@pytest.fixture
def isolated_db():
    # Cada commit de la API libera un savepoint; el escenario completo se revierte.
    with engine.connect() as connection:
        transaction = connection.begin()
        db = Session(bind=connection, join_transaction_mode="create_savepoint", expire_on_commit=False)
        def override():
            yield db
        app.dependency_overrides[get_db] = override
        try:
            yield db
        finally:
            app.dependency_overrides.pop(get_db, None)
            db.close()
            transaction.rollback()
