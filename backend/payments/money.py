"""
The 70.30 money rule, in one place (the client mirrors it in client/src/utils/money.js).

A booking's price is the job's market value. The resident pays 70% of it, and that is what
Stripe charges. The autarquia pays the other 30%, which is the apprentice's pay. The mentor gets
the resident's 70%. The platform takes nothing per job.
"""
from decimal import Decimal, ROUND_HALF_UP

RESIDENT_SHARE = Decimal('0.70')
CENT = Decimal('0.01')


def resident_amount(price):
    """What the resident pays for a job with this market value, in euros, rounded half up to the cent."""
    return (Decimal(price) * RESIDENT_SHARE).quantize(CENT, rounding=ROUND_HALF_UP)


def to_cents(amount):
    """Euros as whole cents, for Stripe."""
    return int((Decimal(amount) * 100).quantize(Decimal('1'), rounding=ROUND_HALF_UP))
