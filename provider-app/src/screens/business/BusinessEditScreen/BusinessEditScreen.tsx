import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, LocateFixed, MapPin } from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { LoadingView } from '@/components/LoadingView';
import { LocationPickerModal } from '@/components/LocationPickerModal';
import { Color } from '@/utils/Theme';
import { INK, LINK, PILL } from '@/utils/modernTheme';
import { useBottomInsetStyle } from '@/hooks/useBottomInsetStyle';

import { FormField } from './FormField';
import { useBusinessEditScreen } from './useBusinessEditScreen';
import { styles } from './styles';

const DESCRIPTION_MAX_LENGTH = 500;

export default function BusinessEditScreen() {
  const withBottomInset = useBottomInsetStyle();
  const {
    isLoading,
    saving,
    form,
    onChange,
    error,
    fieldErrors,
    save,
    mapOpen,
    openMap,
    closeMap,
    applyPickedLocation,
    pinCoords,
    pinChanged,
  } = useBusinessEditScreen();

  if (isLoading) {
    return (
      <View style={styles.root}>
        <AppHeader title="Edit Business" variant="light" />
        <LoadingView />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader title="Edit Business" variant="light" />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={withBottomInset(styles.content)}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <View style={styles.card}>
            <FormField
              label="Business Name"
              required
              value={form.businessName}
              onChangeText={(v) => onChange('businessName', v)}
            />
            <FormField
              label="Phone"
              required
              keyboardType="phone-pad"
              value={form.phone}
              onChangeText={(v) => onChange('phone', v)}
            />
            <FormField
              label="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={(v) => onChange('email', v)}
            />
            <FormField
              label="Description"
              hint={`Shown to customers · ${form.description.length}/${DESCRIPTION_MAX_LENGTH}`}
              multiline
              maxLength={DESCRIPTION_MAX_LENGTH}
              value={form.description}
              onChangeText={(v) => onChange('description', v)}
            />
            <TouchableOpacity style={styles.mapBtn} onPress={openMap} accessibilityRole="button">
              <LocateFixed size={18} color={LINK} />
              <Text style={styles.mapBtnText}>
                {pinCoords ? 'Change location on map' : 'Pin location on map'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.locationNote}>
              At your business now? Open the map and tap “My location” for the most precise spot.
              Not there, or location access is off? Search for the place on the map instead.
            </Text>
            {!!fieldErrors.location && <Text style={styles.fieldError}>{fieldErrors.location}</Text>}
            {pinChanged && (
              <View style={styles.pinnedRow}>
                <Check size={16} color={PILL.green.fg} />
                <Text style={styles.pinnedText}>New location pinned — save to apply it.</Text>
              </View>
            )}
            <FormField
              label="Address"
              required
              error={fieldErrors.addressLine}
              multiline
              trailing={<MapPin size={20} color={INK} strokeWidth={2} />}
              style={styles.address}
              value={form.addressLine}
              onChangeText={(v) => onChange('addressLine', v)}
            />
            <View style={styles.row}>
              <View style={styles.rowItem}>
                <FormField
                  label="City"
                  required
                  error={fieldErrors.city}
                  value={form.city}
                  onChangeText={(v) => onChange('city', v)}
                />
              </View>
              <View style={styles.rowItem}>
                <FormField
                  label="State"
                  required
                  error={fieldErrors.state}
                  value={form.state}
                  onChangeText={(v) => onChange('state', v)}
                />
              </View>
            </View>
            <FormField
              label="Postal Code"
              required
              error={fieldErrors.postalCode}
              keyboardType="number-pad"
              value={form.postalCode}
              onChangeText={(v) => onChange('postalCode', v)}
            />
          </View>

          <View style={styles.addressNote}>
            <Text style={styles.addressNoteTitle}>Please check your address before continuing.</Text>
            <Text style={styles.addressNoteText}>
              This free map may only show the nearby area or city for the spot you pinned, not your exact shop address. Edit the address above so it is complete (shop or building, street, area), and move the pin if it isn’t on your exact location.
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            activeOpacity={0.85}
            onPress={save}
            disabled={saving}
            accessibilityRole="button"
            accessibilityState={{ disabled: saving, busy: saving }}
          >
            {saving ? (
              <ActivityIndicator color={Color.white} />
            ) : (
              <Text style={styles.saveBtnText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <LocationPickerModal
        visible={mapOpen}
        initial={pinCoords}
        onClose={closeMap}
        onConfirm={applyPickedLocation}
      />
    </View>
  );
}
