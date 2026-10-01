"""Quote a ride from the command line.

    python main.py
    python main.py --product xl --distance 5000 --duration 900
    python main.py --promo SAVE15 --surge 30 10
    python main.py --actual 12000 1260     # then settle the trip (stage 3)

--surge takes the zone's open requests and available drivers.
--actual takes the distance in meters and the duration in seconds the trip really took.
"""

import argparse

from rides.app import build_service
from rides.errors import PricingError
from rides.models import RideRequest
from rides.money import format_cents


def print_quote(quote) -> None:
    request = quote.request
    print(f"Quote {quote.quote_id} for {request.rider_id}: {request.product} from {request.zone}")
    print(f"  Base         {format_cents(quote.base_cents):>9}")
    print(f"  Distance     {format_cents(quote.distance_cents):>9}   {request.distance_m / 1000:.1f} km")
    print(f"  Time         {format_cents(quote.time_cents):>9}   {request.duration_s // 60} min")
    print(f"  Trip fare    {format_cents(quote.trip_cents):>9}")
    print(f"  Surge x{quote.surge:<5} {format_cents(quote.surged_cents):>9}")
    if quote.promo_code:
        print(f"  {quote.promo_code:<12}{'-' + format_cents(quote.discount_cents):>10}")
    print(f"  Booking fee  {format_cents(quote.booking_fee_cents):>9}")
    print(f"  Total        {format_cents(quote.total_cents):>9}")


def print_receipt(receipt) -> None:
    how = "repriced on the actual trip" if receipt.repriced else "the upfront price"
    print(f"\nReceipt for {receipt.quote_id}: {how}")
    print(f"  {receipt.distance_m / 1000:.1f} km, {receipt.duration_s // 60} min")
    print(f"  Total        {format_cents(receipt.total_cents):>9}")


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description="Quote a ride.")
    parser.add_argument("--rider", default="r-100")
    parser.add_argument("--product", default="standard")
    parser.add_argument("--zone", default="downtown")
    parser.add_argument("--distance", type=int, default=8400, help="estimated meters")
    parser.add_argument("--duration", type=int, default=1260, help="estimated seconds")
    parser.add_argument("--promo")
    parser.add_argument("--surge", nargs=2, type=int, metavar=("REQUESTS", "DRIVERS"))
    parser.add_argument("--actual", nargs=2, type=int, metavar=("METERS", "SECONDS"))
    args = parser.parse_args(argv)

    service = build_service()
    if args.surge:
        service.market.update(args.zone, *args.surge)
    request = RideRequest(args.rider, args.product, args.zone, args.distance, args.duration)
    try:
        quote = service.quote(request, args.promo)
    except PricingError as error:
        raise SystemExit(f"{type(error).__name__}: {error}")
    print_quote(quote)

    if args.actual:
        print_receipt(service.complete_trip(quote.quote_id, *args.actual))


if __name__ == "__main__":
    main()
