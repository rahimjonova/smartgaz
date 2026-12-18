"""Marshrut tuzatishlari: bekor qilingan marshrut o'rniga yangisini yaratishga ruxsat.

Avval (driver_id, date, mahalla_key) bo'yicha to'liq UNIQUE cheklov bor edi — marshrut bekor
qilinsa yoki yakunlansa, o'sha kuni shu haydovchi uchun shu mahallaga yangi marshrut yaratib
bo'lmasdi. Endi cheklov faqat ochiq (PLANNED, IN_PROGRESS) marshrutlarga qo'llanadi.

Revision ID: 0002_route_fixes
Revises: 0001_initial
Create Date: 2026-12-19
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002_route_fixes"
down_revision: str | None = "0001_initial"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint("uq_delivery_routes_driver_date_mahalla", "delivery_routes", type_="unique")
    op.create_index(
        "uq_delivery_routes_driver_date_mahalla_open",
        "delivery_routes",
        ["driver_id", "date", "mahalla_key"],
        unique=True,
        postgresql_where=sa.text("status IN ('PLANNED', 'IN_PROGRESS')"),
    )


def downgrade() -> None:
    op.drop_index("uq_delivery_routes_driver_date_mahalla_open", table_name="delivery_routes")
    op.create_unique_constraint(
        "uq_delivery_routes_driver_date_mahalla",
        "delivery_routes",
        ["driver_id", "date", "mahalla_key"],
    )
