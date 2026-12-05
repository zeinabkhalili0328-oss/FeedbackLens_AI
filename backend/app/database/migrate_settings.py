from sqlalchemy import inspect, text

from app.database.connection import engine


def migrate_settings():
    inspector = inspect(engine)

    # Business table
    business_columns = {
        column["name"]
        for column in inspector.get_columns("businesses")
    }

    business_migrations = {
        "description": "ALTER TABLE businesses ADD COLUMN description TEXT",
        "email": "ALTER TABLE businesses ADD COLUMN email VARCHAR",
        "website": "ALTER TABLE businesses ADD COLUMN website VARCHAR",
    }

    # Feedback sources table
    source_columns = {
        column["name"]
        for column in inspector.get_columns("feedback_sources")
    }

    source_migrations = {
        "is_active": (
            "ALTER TABLE feedback_sources "
            "ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1"
        )
    }

    with engine.begin() as connection:

        for column, sql in business_migrations.items():
            if column not in business_columns:
                connection.execute(text(sql))
                print(f"Added businesses.{column}")

        for column, sql in source_migrations.items():
            if column not in source_columns:
                connection.execute(text(sql))
                print(f"Added feedback_sources.{column}")

    print("Settings database migration completed successfully.")


if __name__ == "__main__":
    migrate_settings()