import * as Location from 'expo-location';
import { fetchNearbyCare } from '../api';
import { queryNominatimDentists } from './nominatim';
import { queryOverpassDentists } from './overpass';
import { queryPhotonDentists } from './photon';
import { friendlyNearbyError, withTimeout } from './timeout';

function firstPlaces(jobs) {
  return new Promise((resolve, reject) => {
    let pending = jobs.length;
    let lastErr = new Error('No matching clinics were found nearby.');
    jobs.forEach((job) => {
      Promise.resolve(job)
        .then((value) => {
          if (value?.places?.length) {
            resolve(value);
            return;
          }
          pending -= 1;
          if (pending === 0) reject(lastErr);
        })
        .catch((err) => {
          lastErr = err;
          pending -= 1;
          if (pending === 0) reject(lastErr);
        });
    });
  });
}

export async function getUserCoords() {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') {
    const e = new Error('Location permission is off.');
    e.code = 'denied';
    throw e;
  }
  const last = await Location.getLastKnownPositionAsync();
  if (last?.coords) {
    return { lat: last.coords.latitude, lng: last.coords.longitude };
  }
  const pos = await withTimeout(
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }),
    12000,
    'Location',
  );
  return { lat: pos.coords.latitude, lng: pos.coords.longitude };
}

export async function searchNearbyClinics(lat, lng, level = 'moderate') {
  const includeEmergency = level === 'high';
  try {
    return await firstPlaces([
      queryPhotonDentists(lat, lng, { includeEmergency }),
      queryNominatimDentists(lat, lng, { includeEmergency }),
      queryOverpassDentists(lat, lng, { includeEmergency }),
      withTimeout(fetchNearbyCare(lat, lng, level), 15000, 'Server clinic search'),
    ]);
  } catch (err) {
    const e = new Error(friendlyNearbyError(err));
    e.code = err?.code;
    throw e;
  }
}
