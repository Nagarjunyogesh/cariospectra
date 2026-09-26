import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import { careNeed } from '../report/guidance';
import { getUserCoords, searchNearbyClinics } from '../nearby/search';

function formatDistance(km) {
  if (km == null || Number.isNaN(km)) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

function openDirections(place) {
  const dest = `${place.lat},${place.lng}`;
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${dest}&dirflg=d`
      : `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
  Linking.openURL(url).catch(() => {});
}

function openBrowse(lat, lng, query) {
  const q = encodeURIComponent(query || 'dentist');
  const url = `https://www.google.com/maps/search/${q}/@${lat},${lng},14z`;
  Linking.openURL(url).catch(() => {});
}

function mapHtml(user, places, selectedId) {
  const pts = places.map((p) => ({
    id: p.id,
    lat: p.lat,
    lng: p.lng,
    name: p.name,
    selected: p.id === selectedId,
  }));
  const json = JSON.stringify({ user, places: pts }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#m{height:100%;margin:0} .leaflet-control-attribution{font-size:9px}</style>
</head><body><div id="m"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const D = ${json};
const map = L.map('m', { zoomControl: true });
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '&copy; OpenStreetMap'
}).addTo(map);
const bounds = [];
if (D.user) {
  const u = L.circleMarker([D.user.lat, D.user.lng], {
    radius: 8, color: '#1B6FD6', fillColor: '#2E90FA', fillOpacity: 1, weight: 2
  }).addTo(map).bindTooltip('You');
  bounds.push(u.getLatLng());
}
D.places.forEach((p) => {
  const mk = L.circleMarker([p.lat, p.lng], {
    radius: p.selected ? 10 : 7,
    color: p.selected ? '#E5484D' : '#0F2740',
    fillColor: p.selected ? '#E5484D' : '#2E90FA',
    fillOpacity: 0.95, weight: 2
  }).addTo(map);
  mk.bindTooltip(p.name);
  mk.on('click', () => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(p.id));
  bounds.push(mk.getLatLng());
});
if (bounds.length) map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
else map.setView([D.user.lat, D.user.lng], 13);
</script></body></html>`;
}

export default function NearbyCare({ result, profile }) {
  const need = useMemo(() => careNeed(result, profile), [result, profile]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);
  const [payload, setPayload] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const load = async () => {
    if (!need.show) return;
    setStatus('locating');
    setError('');
    try {
      const coords = await getUserCoords();
      setUser(coords);
      setStatus('loading');
      const data = await searchNearbyClinics(coords.lat, coords.lng, need.level);
      setPayload(data);
      setSelectedId(data.places?.[0]?.id || null);
      setStatus('ready');
    } catch (e) {
      if (e.code === 'denied') {
        setStatus('denied');
        return;
      }
      setError(e.message || 'Could not find nearby clinics. Check your internet and try again.');
      setStatus('error');
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [need.show, need.level]);

  if (!need.show) return null;

  const places = payload?.places || [];

  return (
    <View style={styles.wrap}>
      <Text style={styles.kicker}>Nearby care</Text>
      <Text style={styles.title}>{need.headline}</Text>
      <Text style={styles.blurb}>{need.blurb}</Text>

      {status === 'denied' && (
        <View style={styles.box}>
          <Text style={styles.msg}>
            Location is used only to list dentists near you. Nothing is stored on the server.
          </Text>
          <Pressable style={styles.primary} onPress={load}>
            <Text style={styles.primaryText}>Allow location</Text>
          </Pressable>
        </View>
      )}

      {(status === 'locating' || status === 'loading') && (
        <View style={styles.box}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.msg}>
            {status === 'locating' ? 'Getting your location…' : 'Finding matching clinics…'}
          </Text>
        </View>
      )}

      {status === 'error' && (
        <View style={styles.box}>
          <Text style={styles.msg}>{error}</Text>
          <Pressable style={styles.primary} onPress={load}>
            <Text style={styles.primaryText}>Try again</Text>
          </Pressable>
          {user ? (
            <Pressable onPress={() => openBrowse(user.lat, user.lng, need.mapsQuery)}>
              <Text style={styles.browseText}>Browse dentists on the map</Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {status === 'ready' && user && (
        <>
          {places.length > 0 ? (
            <View style={styles.mapWrap}>
              <WebView
                originWhitelist={['*']}
                source={{ html: mapHtml(user, places, selectedId) }}
                style={styles.map}
                onMessage={(e) => setSelectedId(e.nativeEvent.data)}
                scrollEnabled={false}
              />
            </View>
          ) : (
            <View style={styles.box}>
              <Text style={styles.msg}>
                No dental clinics were found nearby that match this screening. Browse the map to look
                further out.
              </Text>
            </View>
          )}

          {places.map((p, i) => {
            const active = p.id === selectedId;
            return (
              <Pressable
                key={p.id}
                onPress={() => setSelectedId(p.id)}
                style={[styles.card, active && styles.cardOn]}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.rank}>{i === 0 ? 'Best match' : p.kind}</Text>
                  <Text style={styles.dist}>{formatDistance(p.distance_km)}</Text>
                </View>
                <Text style={styles.name}>{p.name}</Text>
                <Text style={styles.why}>{p.why}</Text>
                <View style={styles.metaRow}>
                  {p.rating != null ? (
                    <Text style={styles.meta}>
                      ★ {Number(p.rating).toFixed(1)}
                      {p.reviews ? `  ·  ${p.reviews} reviews` : ''}
                    </Text>
                  ) : (
                    <Text style={styles.metaMuted}>
                      {i === 0 ? 'Closest strong match for this issue' : 'Matched to this issue'}
                    </Text>
                  )}
                  {p.open_now === true ? <Text style={styles.open}>Open now</Text> : null}
                  {p.emergency ? <Text style={styles.emerg}>Emergency / hospital</Text> : null}
                </View>
                {p.address ? <Text style={styles.addr}>{p.address}</Text> : null}
                <View style={styles.actions}>
                  <Pressable style={styles.dir} onPress={() => openDirections(p)}>
                    <Ionicons name="navigate" size={14} color="#fff" />
                    <Text style={styles.dirText}>Directions</Text>
                  </Pressable>
                  {p.phone ? (
                    <Pressable style={styles.call} onPress={() => Linking.openURL(`tel:${p.phone}`)}>
                      <Ionicons name="call-outline" size={14} color={colors.primary} />
                      <Text style={styles.callText}>Call</Text>
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            );
          })}

          <Pressable style={styles.browse} onPress={() => openBrowse(user.lat, user.lng, need.mapsQuery)}>
            <Ionicons name="map-outline" size={18} color={colors.primary} />
            <Text style={styles.browseText}>Browse more on the map</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.lg },
  kicker: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  blurb: { fontSize: 13.5, color: colors.textMuted, lineHeight: 20, marginTop: 4, marginBottom: spacing.sm },
  box: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
  },
  msg: { fontSize: 13.5, color: colors.textMuted, textAlign: 'center', lineHeight: 19 },
  primary: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  mapWrap: {
    height: 180,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  map: { flex: 1, backgroundColor: colors.primarySoft },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardOn: { borderColor: colors.primary, borderWidth: 1.5 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rank: { fontSize: 11, fontWeight: '800', color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.4 },
  dist: { fontSize: 13, fontWeight: '800', color: colors.text },
  name: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 4 },
  why: { fontSize: 13, color: colors.textMuted, marginTop: 3, lineHeight: 18 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, alignItems: 'center' },
  meta: { fontSize: 13, fontWeight: '700', color: colors.text },
  metaMuted: { fontSize: 12.5, color: colors.textFaint },
  open: { fontSize: 12, fontWeight: '700', color: colors.success },
  emerg: { fontSize: 12, fontWeight: '700', color: colors.danger },
  addr: { fontSize: 12.5, color: colors.textMuted, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  dir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dirText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  callText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  browse: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  browseText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
});
