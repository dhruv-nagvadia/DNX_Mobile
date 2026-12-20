import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { LocateFixed, MapPin, Search, X } from 'lucide-react-native';

import { getDeviceLocation, reverseGeocode } from '@/utils/location';
import { PlaceResult, searchPlaces } from '@/utils/placeSearch';
import { Color } from '@/utils/Theme';
import { INK, LINK } from '@/utils/modernTheme';

import { buildMapHtml } from './mapHtml';
import { styles } from './styles';

/** The spot the owner confirmed, with whatever address parts could be worked out for it. */
export interface PickedLocation {
  lat: number;
  lng: number;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

interface LocationPickerModalProps {
  visible: boolean;
  /** Where the map opens when the business already has a pin. */
  initial: { lat: number; lng: number } | null;
  onClose: () => void;
  onConfirm: (picked: PickedLocation) => void;
}

// Centre of India, shown until a spot is chosen.
const INDIA = { lat: 22.8, lng: 79.6, zoom: 5 };
const PICKED_ZOOM = 17;

const addressLine = (p: PickedLocation) =>
  [p.address, p.city, p.state, p.postalCode].filter(Boolean).join(', ');

/**
 * Full-screen "pin your business" map: search for a place, jump to the current location, or move the
 * map so the red pin sits on the shop. Confirming hands back the coordinates and the address parts.
 */
export function LocationPickerModal({
  visible,
  initial,
  onClose,
  onConfirm,
}: LocationPickerModalProps) {
  const insets = useSafeAreaInsets();
  const web = useRef<WebView<object>>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  const [picked, setPicked] = useState<PickedLocation | null>(null);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const lookup = useRef(0);
  // Search favours places near the pin; a ref so moving the map doesn't re-run the search.
  const nearRef = useRef<{ lat: number; lng: number } | undefined>(undefined);
  nearRef.current = picked ? { lat: picked.lat, lng: picked.lng } : (initial ?? undefined);

  // Start fresh each time the screen opens; reopening on an existing business shows its pin.
  useEffect(() => {
    if (!visible) return;
    setQuery('');
    setResults([]);
    setSearched(false);
    setMessage(null);
    setPicked(initial ? { lat: initial.lat, lng: initial.lng } : null);
    setResolving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const html = React.useMemo(
    () => buildMapHtml(initial ? { ...initial, zoom: PICKED_ZOOM } : INDIA),
    // The map page is built once per opening; later moves go through `setCenter`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visible],
  );

  const recenter = useCallback((lat: number, lng: number) => {
    web.current?.injectJavaScript(`window.setCenter(${lat}, ${lng}, ${PICKED_ZOOM}); true;`);
  }, []);

  /**
   * Pins a spot and looks up its address. `parts` (already known) show straight away; with
   * `refine` the address is still read off the pinned spot afterwards — that gives the real
   * town, state and PIN — and `parts` only fill whatever it leaves empty.
   */
  const pin = useCallback(
    async (lat: number, lng: number, parts?: Partial<PickedLocation>, refine = false) => {
      const request = ++lookup.current;
      setMessage(null);
      if (parts && !refine) {
        setPicked({ lat, lng, ...parts });
        setResolving(false);
        return;
      }
      setPicked({ lat, lng, ...parts });
      setResolving(true);
      const found = await reverseGeocode(lat, lng);
      // A newer move arrived while this lookup ran — let that one win.
      if (request !== lookup.current) return;
      setPicked({
        lat,
        lng,
        address: found.address ?? parts?.address,
        city: found.city ?? parts?.city,
        state: found.state ?? parts?.state,
        postalCode: found.postalCode ?? parts?.postalCode,
      });
      setResolving(false);
    },
    [],
  );

  const onMessage = useCallback(
    (e: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(e.nativeEvent.data) as { type: string; lat?: number; lng?: number };
        if (msg.type === 'move' && msg.lat != null && msg.lng != null) {
          Keyboard.dismiss();
          setResults([]);
          pin(msg.lat, msg.lng);
        }
      } catch {
        // Ignore anything that isn't one of our messages.
      }
    },
    [pin],
  );

  // Debounced place search.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearched(false);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      const found = await searchPlaces(q, nearRef.current);
      if (cancelled) return;
      setResults(found);
      setSearched(true);
      setSearching(false);
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const choose = useCallback(
    (p: PlaceResult) => {
      Keyboard.dismiss();
      setResults([]);
      setSearched(false);
      setQuery('');
      recenter(p.latitude, p.longitude);
      pin(
        p.latitude,
        p.longitude,
        {
          address: p.address ?? undefined,
          city: p.city ?? undefined,
          state: p.state ?? undefined,
          postalCode: p.postalCode ?? undefined,
        },
        true,
      );
    },
    [pin, recenter],
  );

  const useMyLocation = useCallback(async () => {
    Keyboard.dismiss();
    setLocating(true);
    setMessage(null);
    const loc = await getDeviceLocation();
    setLocating(false);
    if (!loc) {
      setMessage(
        'Couldn’t get your location. Allow location access and turn on GPS, or search for your place above.',
      );
      return;
    }
    recenter(loc.lat, loc.lng);
    pin(loc.lat, loc.lng, {
      address: loc.address,
      city: loc.city,
      state: loc.state,
      postalCode: loc.postalCode,
    });
  }, [pin, recenter]);

  const summary = picked ? addressLine(picked) : '';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor={Color.white} />

        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Pin your business</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={24} color={INK} />
            </TouchableOpacity>
          </View>
          <View style={styles.searchBox}>
            <Search size={18} color={INK} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search your shop, building or area"
              placeholderTextColor="#8B93A7"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Search for your business location"
            />
            {searching && <ActivityIndicator size="small" color={LINK} />}
            {!!query && !searching && (
              <Pressable
                onPress={() => setQuery('')}
                hitSlop={10}
                accessibilityLabel="Clear search"
              >
                <X size={16} color="#8B93A7" />
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.mapWrap}>
          {/* The library types its props as `WebViewProps & P` with P defaulting to undefined (= never); `object` fixes that. */}
          <WebView<object>
            ref={web}
            source={{ html, baseUrl: 'https://localhost' }}
            originWhitelist={['*']}
            onMessage={onMessage}
            javaScriptEnabled
            domStorageEnabled
            setSupportMultipleWindows={false}
            style={styles.web}
          />

          {(results.length > 0 || (searched && !searching)) && (
            <View style={styles.results}>
              {results.map((r) => (
                <TouchableOpacity
                  key={`${r.latitude},${r.longitude}`}
                  style={styles.result}
                  onPress={() => choose(r)}
                  accessibilityRole="button"
                >
                  <MapPin size={18} color={LINK} />
                  <View style={styles.resultText}>
                    <Text style={styles.resultTitle} numberOfLines={1}>
                      {r.label}
                    </Text>
                    <Text style={styles.resultSub} numberOfLines={1}>
                      {[r.city, r.state, r.postalCode].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
              {results.length === 0 && (
                <Text style={styles.noResults}>
                  Not on the map yet. Search a nearby area or landmark, then move the map until the
                  pin is on your exact spot.
                </Text>
              )}
            </View>
          )}
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <Text style={styles.sheetLabel}>Selected location</Text>
          {resolving ? (
            <View style={styles.resolvingRow}>
              <ActivityIndicator size="small" color={LINK} />
              <Text style={styles.sheetHint}>Finding the address…</Text>
            </View>
          ) : picked ? (
            <Text style={styles.sheetAddress} numberOfLines={2}>
              {summary || 'Pin placed — you can fill in the address on the next screen.'}
            </Text>
          ) : (
            <Text style={styles.sheetHint}>
              Search for your place, use your current location, or move the map so the pin sits on
              your shop.
            </Text>
          )}
          {!!message && <Text style={styles.sheetError}>{message}</Text>}

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.locateBtn}
              onPress={useMyLocation}
              disabled={locating}
              accessibilityRole="button"
            >
              {locating ? (
                <ActivityIndicator size="small" color={LINK} />
              ) : (
                <LocateFixed size={18} color={LINK} />
              )}
              <Text style={styles.locateText}>{locating ? 'Locating…' : 'My location'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, (!picked || resolving) && styles.confirmDisabled]}
              onPress={() => picked && onConfirm(picked)}
              disabled={!picked || resolving}
              accessibilityRole="button"
            >
              <Text style={styles.confirmText}>Confirm location</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
