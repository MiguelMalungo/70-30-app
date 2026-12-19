"""Creating a payment intent charges the resident 70% of the booking price. Stripe is mocked."""
from datetime import timedelta
from decimal import Decimal
from unittest import mock

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from bookings.models import Booking
from payments.models import EscrowPayment

User = get_user_model()


@pytest.fixture
def booking_for():
    def make(price):
        mentor = User.objects.create_user(username=f'mentor_{price}', password='pw', user_type=User.UserType.MENTOR)
        resident = User.objects.create_user(username=f'resident_{price}', password='pw', user_type=User.UserType.MENTEE)
        start = timezone.now() + timedelta(days=1)
        return Booking.objects.create(
            mentor=mentor, mentee=resident, start_time=start, end_time=start + timedelta(hours=2),
            price=Decimal(price),
        )
    return make


@pytest.mark.django_db
@pytest.mark.parametrize('price, cents, recorded', [
    ('49.90', 3493, Decimal('34.93')),
    ('85.00', 5950, Decimal('59.50')),
])
def test_create_intent_charges_seventy_percent(booking_for, price, cents, recorded):
    booking = booking_for(price)
    client = APIClient()
    client.force_authenticate(user=booking.mentee)
    fake_intent = mock.Mock(id='pi_test_123', client_secret='pi_test_123_secret')

    with mock.patch('payments.views.stripe.PaymentIntent.create', return_value=fake_intent) as create:
        response = client.post(reverse('payments:create-intent'), {'booking_id': booking.id}, format='json')

    assert response.status_code == 201, response.data
    assert create.call_args.kwargs['amount'] == cents
    payment = EscrowPayment.objects.get(booking=booking)
    assert payment.amount == recorded
