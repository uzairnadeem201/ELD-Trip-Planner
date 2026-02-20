import json
import traceback
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .hos_engine import plan_trip


@csrf_exempt
@require_http_methods(["POST"])
def plan_trip_view(request):
    """API endpoint to plan a trip with HOS compliance."""
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    current_location = body.get('current_location', '').strip()
    pickup_location = body.get('pickup_location', '').strip()
    dropoff_location = body.get('dropoff_location', '').strip()
    current_cycle_used = body.get('current_cycle_used', 0)

    if not current_location:
        return JsonResponse({'error': 'Current location is required'}, status=400)
    if not pickup_location:
        return JsonResponse({'error': 'Pickup location is required'}, status=400)
    if not dropoff_location:
        return JsonResponse({'error': 'Dropoff location is required'}, status=400)

    try:
        current_cycle_used = float(current_cycle_used)
    except (TypeError, ValueError):
        return JsonResponse({'error': 'Cycle hours must be a number'}, status=400)

    if current_cycle_used < 0 or current_cycle_used > 70:
        return JsonResponse({'error': 'Cycle hours must be between 0 and 70'}, status=400)

    try:
        result = plan_trip(current_location, pickup_location, dropoff_location, current_cycle_used)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        traceback.print_exc()
        return JsonResponse({'error': f'Trip planning failed: {str(e)}'}, status=500)


def health_check(request):
    """Simple health check endpoint."""
    return JsonResponse({'status': 'ok'})
