"""
HOS (Hours of Service) Trip Planning Engine

Implements FMCSA HOS regulations for property-carrying drivers:
- 11-hour driving limit
- 14-hour driving window
- 30-minute break after 8 cumulative hours of driving
- 10 consecutive hours off-duty required to reset
- 70-hour/8-day cycle limit
- Fuel stop every 1,000 miles
- 1 hour for pickup and dropoff
"""

import requests
import math
import time as time_module
from datetime import datetime, timedelta

# HOS Constants
MAX_DRIVING_HOURS = 11
MAX_WINDOW_HOURS = 14
REQUIRED_REST_HOURS = 10
BREAK_AFTER_HOURS = 8
BREAK_DURATION_HOURS = 0.5
MAX_CYCLE_HOURS = 70
CYCLE_RESTART_HOURS = 34
FUEL_EVERY_MILES = 1000
FUEL_STOP_HOURS = 0.5
PICKUP_HOURS = 1.0
DROPOFF_HOURS = 1.0
AVG_SPEED_MPH = 55

NOMINATIM_HEADERS = {'User-Agent': 'ELD-Trip-Planner/1.0 (educational-project)'}


def geocode(address):
    """Geocode an address to lat/lng using Nominatim."""
    url = "https://nominatim.openstreetmap.org/search"
    params = {'q': address, 'format': 'json', 'limit': 1, 'addressdetails': 1}
    resp = requests.get(url, params=params, headers=NOMINATIM_HEADERS, timeout=10)
    resp.raise_for_status()
    data = resp.json()
    if not data:
        raise ValueError(f"Could not find location: {address}")
    result = data[0]
    addr = result.get('address', {})
    city = (addr.get('city') or addr.get('town') or addr.get('village')
            or addr.get('county') or address.split(',')[0].strip())
    state = addr.get('state', '')
    short_name = f"{city}, {state}" if state else city
    return {
        'lat': float(result['lat']),
        'lng': float(result['lon']),
        'name': short_name,
        'display_name': result.get('display_name', address)
    }


def reverse_geocode_simple(lat, lng):
    """Reverse geocode to get a short city, state string."""
    try:
        url = "https://nominatim.openstreetmap.org/reverse"
        params = {'lat': lat, 'lon': lng, 'format': 'json', 'zoom': 10}
        resp = requests.get(url, params=params, headers=NOMINATIM_HEADERS, timeout=10)
        data = resp.json()
        addr = data.get('address', {})
        city = (addr.get('city') or addr.get('town') or addr.get('village')
                or addr.get('county', ''))
        state = addr.get('state', '')
        if city:
            return f"{city}, {state}" if state else city
    except Exception:
        pass
    return f"{lat:.2f}, {lng:.2f}"


def get_route(origin, destination):
    """Get driving route between two points using OSRM."""
    coords = f"{origin['lng']},{origin['lat']};{destination['lng']},{destination['lat']}"
    url = f"http://router.project-osrm.org/route/v1/driving/{coords}"
    params = {'overview': 'full', 'geometries': 'geojson', 'steps': 'true'}
    resp = requests.get(url, params=params, timeout=15)
    resp.raise_for_status()
    data = resp.json()
    if data.get('code') != 'Ok' or not data.get('routes'):
        raise ValueError(f"Could not find route between {origin['name']} and {destination['name']}")
    route = data['routes'][0]
    distance_miles = route['distance'] * 0.000621371
    # GeoJSON coords are [lng, lat], convert to [lat, lng] for Leaflet
    coordinates = [[c[1], c[0]] for c in route['geometry']['coordinates']]
    return {
        'distance_miles': distance_miles,
        'coordinates': coordinates,
    }


def haversine(coord1, coord2):
    """Distance in miles between two [lat, lng] points."""
    R = 3959
    lat1, lon1 = math.radians(coord1[0]), math.radians(coord1[1])
    lat2, lon2 = math.radians(coord2[0]), math.radians(coord2[1])
    dlat, dlon = lat2 - lat1, lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return R * 2 * math.asin(math.sqrt(a))


def cumulative_distances(coordinates):
    """Compute cumulative distances along a polyline."""
    dists = [0.0]
    for i in range(1, len(coordinates)):
        dists.append(dists[-1] + haversine(coordinates[i - 1], coordinates[i]))
    return dists


def interpolate_point(coordinates, cum_dists, target_dist):
    """Get [lat, lng] at a specific distance along the polyline."""
    if target_dist <= 0:
        return coordinates[0]
    if target_dist >= cum_dists[-1]:
        return coordinates[-1]
    for i in range(1, len(cum_dists)):
        if cum_dists[i] >= target_dist:
            seg_len = cum_dists[i] - cum_dists[i - 1]
            t = (target_dist - cum_dists[i - 1]) / seg_len if seg_len > 0 else 0
            lat = coordinates[i - 1][0] + t * (coordinates[i][0] - coordinates[i - 1][0])
            lng = coordinates[i - 1][1] + t * (coordinates[i][1] - coordinates[i - 1][1])
            return [lat, lng]
    return coordinates[-1]


def plan_trip(current_location, pickup_location, dropoff_location, current_cycle_used):
    """
    Plan a trip with HOS-compliant stops and generate daily log data.

    Returns route info, stops, events timeline, and daily log sheets.
    """
    # Geocode all locations (with rate-limit-friendly delays)
    current = geocode(current_location)
    time_module.sleep(1.1)
    pickup = geocode(pickup_location)
    time_module.sleep(1.1)
    dropoff = geocode(dropoff_location)
    time_module.sleep(1.1)

    # Get routes
    route_to_pickup = get_route(current, pickup)
    route_to_dropoff = get_route(pickup, dropoff)

    # Combine route coordinates
    all_coordinates = route_to_pickup['coordinates'] + route_to_dropoff['coordinates'][1:]
    total_distance = route_to_pickup['distance_miles'] + route_to_dropoff['distance_miles']

    # Build leg info
    legs = [
        {'from': current_location, 'to': pickup_location,
         'distance_miles': round(route_to_pickup['distance_miles'], 1)},
        {'from': pickup_location, 'to': dropoff_location,
         'distance_miles': round(route_to_dropoff['distance_miles'], 1)},
    ]

    # Trip segments to simulate
    segments = [
        {'type': 'drive', 'distance': route_to_pickup['distance_miles'],
         'coordinates': route_to_pickup['coordinates'],
         'description': f"Drive to pickup"},
        {'type': 'on_duty', 'duration': PICKUP_HOURS,
         'location': pickup, 'description': f"Pickup at {pickup['name']}"},
        {'type': 'drive', 'distance': route_to_dropoff['distance_miles'],
         'coordinates': route_to_dropoff['coordinates'],
         'description': f"Drive to dropoff"},
        {'type': 'on_duty', 'duration': DROPOFF_HOURS,
         'location': dropoff, 'description': f"Dropoff at {dropoff['name']}"},
    ]

    # ---- Simulate the trip ----
    start_time = datetime.now().replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)
    current_time = start_time

    # HOS state
    driving_hours = 0.0
    window_start = None
    driving_since_break = 0.0
    cycle_hours = float(current_cycle_used)
    miles_since_fuel = 0.0

    events = []
    stops = []

    def window_elapsed():
        if window_start is None:
            return 0.0
        return (current_time - window_start).total_seconds() / 3600

    def ensure_window():
        nonlocal window_start
        if window_start is None:
            window_start = current_time

    def take_rest(location, hours, description):
        nonlocal current_time, driving_hours, driving_since_break, window_start
        events.append({
            'type': 'off_duty',
            'start_time': current_time.isoformat(),
            'end_time': (current_time + timedelta(hours=hours)).isoformat(),
            'duration_hours': hours,
            'description': description,
            'location': location,
        })
        stops.append({
            'type': 'rest',
            'location': location,
            'time': current_time.isoformat(),
            'duration_hours': hours,
            'description': description,
        })
        current_time += timedelta(hours=hours)
        driving_hours = 0.0
        driving_since_break = 0.0
        window_start = None

    def take_cycle_restart(location):
        nonlocal cycle_hours
        take_rest(location, CYCLE_RESTART_HOURS, "34-hour restart (cycle limit reached)")
        cycle_hours = 0.0

    def take_10hr_rest(location):
        take_rest(location, REQUIRED_REST_HOURS, "10-hour rest (mandatory)")

    def take_30min_break(location):
        nonlocal current_time, driving_since_break
        events.append({
            'type': 'off_duty',
            'start_time': current_time.isoformat(),
            'end_time': (current_time + timedelta(hours=BREAK_DURATION_HOURS)).isoformat(),
            'duration_hours': BREAK_DURATION_HOURS,
            'description': '30-minute break',
            'location': location,
        })
        stops.append({
            'type': 'break',
            'location': location,
            'time': current_time.isoformat(),
            'duration_hours': BREAK_DURATION_HOURS,
            'description': '30-minute break',
        })
        current_time += timedelta(hours=BREAK_DURATION_HOURS)
        driving_since_break = 0.0

    def take_fuel_stop(location):
        nonlocal current_time, cycle_hours, miles_since_fuel, driving_since_break
        events.append({
            'type': 'on_duty',
            'start_time': current_time.isoformat(),
            'end_time': (current_time + timedelta(hours=FUEL_STOP_HOURS)).isoformat(),
            'duration_hours': FUEL_STOP_HOURS,
            'description': 'Fuel stop',
            'location': location,
        })
        stops.append({
            'type': 'fuel',
            'location': location,
            'time': current_time.isoformat(),
            'duration_hours': FUEL_STOP_HOURS,
            'description': 'Fuel stop',
        })
        current_time += timedelta(hours=FUEL_STOP_HOURS)
        cycle_hours += FUEL_STOP_HOURS
        miles_since_fuel = 0.0
        # Fuel stop is 30 min of non-driving, counts as qualifying break
        if FUEL_STOP_HOURS >= 0.5:
            driving_since_break = 0.0

    for segment in segments:
        if segment['type'] == 'on_duty':
            # Pickup or dropoff
            ensure_window()
            duration = segment['duration']
            loc = segment['location']

            # Check if we need rest before this on-duty time
            if window_elapsed() + duration > MAX_WINDOW_HOURS:
                take_10hr_rest(loc)
                ensure_window()
            if cycle_hours + duration > MAX_CYCLE_HOURS:
                take_cycle_restart(loc)
                ensure_window()

            events.append({
                'type': 'on_duty',
                'start_time': current_time.isoformat(),
                'end_time': (current_time + timedelta(hours=duration)).isoformat(),
                'duration_hours': duration,
                'description': segment['description'],
                'location': loc,
            })
            stop_type = 'pickup' if 'Pickup' in segment['description'] else 'dropoff'
            stops.append({
                'type': stop_type,
                'location': loc,
                'time': current_time.isoformat(),
                'duration_hours': duration,
                'description': segment['description'],
            })
            current_time += timedelta(hours=duration)
            cycle_hours += duration
            # 1-hour on-duty counts as qualifying break (>= 30 min)
            driving_since_break = 0.0

        elif segment['type'] == 'drive':
            seg_coords = segment['coordinates']
            seg_distance = segment['distance']
            seg_cum_dists = cumulative_distances(seg_coords)
            seg_total_dist = seg_cum_dists[-1] if seg_cum_dists else seg_distance
            dist_covered = 0.0
            remaining = seg_distance

            while remaining > 0.5:  # more than 0.5 miles left
                ensure_window()

                # How far/long can we drive before each constraint?
                t_break = max(0, BREAK_AFTER_HOURS - driving_since_break)
                t_driving = max(0, MAX_DRIVING_HOURS - driving_hours)
                t_window = max(0, MAX_WINDOW_HOURS - window_elapsed())
                t_cycle = max(0, MAX_CYCLE_HOURS - cycle_hours)
                t_fuel = max(0, (FUEL_EVERY_MILES - miles_since_fuel) / AVG_SPEED_MPH) if AVG_SPEED_MPH > 0 else 999
                t_finish = remaining / AVG_SPEED_MPH

                drive_time = min(t_break, t_driving, t_window, t_cycle, t_fuel, t_finish)
                drive_time = max(drive_time, 0)

                if drive_time >= 0.01:
                    drive_dist = min(drive_time * AVG_SPEED_MPH, remaining)
                    drive_time = drive_dist / AVG_SPEED_MPH  # recalculate for precision

                    frac_start = dist_covered / seg_distance if seg_distance > 0 else 0
                    dist_covered += drive_dist
                    frac_end = dist_covered / seg_distance if seg_distance > 0 else 1

                    start_pos = interpolate_point(seg_coords, seg_cum_dists,
                                                  frac_start * seg_total_dist)
                    end_pos = interpolate_point(seg_coords, seg_cum_dists,
                                                frac_end * seg_total_dist)

                    events.append({
                        'type': 'driving',
                        'start_time': current_time.isoformat(),
                        'end_time': (current_time + timedelta(hours=drive_time)).isoformat(),
                        'duration_hours': round(drive_time, 4),
                        'description': f"Driving ({drive_dist:.0f} mi)",
                        'start_location': {'lat': start_pos[0], 'lng': start_pos[1]},
                        'end_location': {'lat': end_pos[0], 'lng': end_pos[1]},
                        'distance_miles': round(drive_dist, 1),
                    })

                    current_time += timedelta(hours=drive_time)
                    driving_hours += drive_time
                    driving_since_break += drive_time
                    cycle_hours += drive_time
                    miles_since_fuel += drive_dist
                    remaining -= drive_dist

                if remaining <= 0.5:
                    break

                # Determine stop location
                frac = dist_covered / seg_distance if seg_distance > 0 else 1
                stop_pos = interpolate_point(seg_coords, seg_cum_dists,
                                             frac * seg_total_dist)
                stop_loc = {'lat': stop_pos[0], 'lng': stop_pos[1], 'name': ''}

                # Determine which constraint was hit and take appropriate stop
                hit_cycle = cycle_hours >= MAX_CYCLE_HOURS - 0.01
                hit_driving = driving_hours >= MAX_DRIVING_HOURS - 0.01
                hit_window = window_elapsed() >= MAX_WINDOW_HOURS - 0.01
                hit_break = driving_since_break >= BREAK_AFTER_HOURS - 0.01
                hit_fuel = miles_since_fuel >= FUEL_EVERY_MILES - 1

                if hit_cycle:
                    take_cycle_restart(stop_loc)
                elif hit_driving or hit_window:
                    take_10hr_rest(stop_loc)
                elif hit_fuel and hit_break:
                    # Fuel stop serves double duty as 30-min break
                    take_fuel_stop(stop_loc)
                elif hit_break:
                    take_30min_break(stop_loc)
                elif hit_fuel:
                    take_fuel_stop(stop_loc)
                else:
                    # Shouldn't happen, but safety valve
                    take_30min_break(stop_loc)

    # Reverse geocode key stop locations (with rate limiting)
    for stop in stops:
        loc = stop.get('location', {})
        if loc and not loc.get('name'):
            try:
                time_module.sleep(1.1)
                loc['name'] = reverse_geocode_simple(loc['lat'], loc['lng'])
            except Exception:
                loc['name'] = f"{loc.get('lat', 0):.2f}, {loc.get('lng', 0):.2f}"

    # Generate daily log sheets
    daily_logs = _generate_daily_logs(events, start_time)

    end_time = current_time
    total_driving = sum(e['duration_hours'] for e in events if e['type'] == 'driving')

    return {
        'route': {
            'coordinates': all_coordinates,
            'total_distance_miles': round(total_distance, 1),
            'legs': legs,
        },
        'stops': stops,
        'events': events,
        'daily_logs': daily_logs,
        'summary': {
            'start_time': start_time.isoformat(),
            'end_time': end_time.isoformat(),
            'total_trip_hours': round((end_time - start_time).total_seconds() / 3600, 1),
            'total_driving_hours': round(total_driving, 1),
            'total_distance_miles': round(total_distance, 1),
            'number_of_stops': len(stops),
            'number_of_log_days': len(daily_logs),
        },
        'locations': {
            'current': current,
            'pickup': pickup,
            'dropoff': dropoff,
        }
    }


def _generate_daily_logs(events, trip_start):
    """Split events into per-day log sheets (midnight to midnight)."""
    if not events:
        return []

    first_time = datetime.fromisoformat(events[0]['start_time'])
    last_time = datetime.fromisoformat(events[-1]['end_time'])
    start_date = first_time.date()
    end_date = last_time.date()

    daily_logs = []
    current_date = start_date

    while current_date <= end_date:
        day_start = datetime.combine(current_date, datetime.min.time())
        day_end = day_start + timedelta(days=1)

        day_events = []
        total_miles = 0.0

        for event in events:
            ev_start = datetime.fromisoformat(event['start_time'])
            ev_end = datetime.fromisoformat(event['end_time'])

            if ev_end <= day_start or ev_start >= day_end:
                continue

            clipped_start = max(ev_start, day_start)
            clipped_end = min(ev_end, day_end)
            start_hour = (clipped_start - day_start).total_seconds() / 3600
            end_hour = (clipped_end - day_start).total_seconds() / 3600

            if end_hour - start_hour < 0.001:
                continue

            day_events.append({
                'type': event['type'],
                'start_hour': round(start_hour, 4),
                'end_hour': round(end_hour, 4),
                'description': event.get('description', ''),
                'location': event.get('location', event.get('end_location', {})),
            })

            if event['type'] == 'driving' and 'distance_miles' in event:
                ev_dur = (ev_end - ev_start).total_seconds() / 3600
                clip_dur = (clipped_end - clipped_start).total_seconds() / 3600
                if ev_dur > 0:
                    total_miles += event['distance_miles'] * (clip_dur / ev_dur)

        # Fill gaps with off_duty
        day_events.sort(key=lambda e: e['start_hour'])
        filled = []
        last_end = 0.0

        for ev in day_events:
            if ev['start_hour'] > last_end + 0.01:
                filled.append({
                    'type': 'off_duty',
                    'start_hour': round(last_end, 4),
                    'end_hour': round(ev['start_hour'], 4),
                    'description': 'Off Duty',
                    'location': {},
                })
            filled.append(ev)
            last_end = ev['end_hour']

        if last_end < 23.99:
            filled.append({
                'type': 'off_duty',
                'start_hour': round(last_end, 4),
                'end_hour': 24.0,
                'description': 'Off Duty',
                'location': {},
            })

        # Calculate totals
        totals = {'off_duty': 0, 'sleeper_berth': 0, 'driving': 0, 'on_duty': 0}
        for ev in filled:
            dur = ev['end_hour'] - ev['start_hour']
            if ev['type'] in totals:
                totals[ev['type']] += dur
        totals = {k: round(v, 2) for k, v in totals.items()}

        daily_logs.append({
            'date': current_date.isoformat(),
            'total_miles_driving': round(total_miles, 1),
            'events': filled,
            'totals': totals,
        })

        current_date += timedelta(days=1)

    return daily_logs
