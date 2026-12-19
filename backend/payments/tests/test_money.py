"""The money rule: the resident pays 70% of the market price, rounded half up to the cent."""
from decimal import Decimal

import pytest

from payments.money import RESIDENT_SHARE, resident_amount, to_cents


def test_resident_share_is_seventy_percent():
    assert RESIDENT_SHARE == Decimal('0.70')


@pytest.mark.parametrize('price, euros, cents', [
    (Decimal('49.90'), Decimal('34.93'), 3493),
    (Decimal('85.00'), Decimal('59.50'), 5950),
    (Decimal('80'), Decimal('56.00'), 5600),
    (Decimal('12.35'), Decimal('8.65'), 865),   # 8.645 rounds half up, like the client's money.js
    (Decimal('0.05'), Decimal('0.04'), 4),
])
def test_resident_amount_and_cents(price, euros, cents):
    assert resident_amount(price) == euros
    assert to_cents(resident_amount(price)) == cents
