import React from 'react';
import { Pressable, PressableProps, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  createBottomTabNavigator,
  type BottomTabBarButtonProps,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Home, Store, User, type LucideIcon } from 'lucide-react-native';

import { ROUTES, RootStackParamList } from './routes';
import { styles } from './styles';
import { Color, FontWeight } from '@/utils/Theme';
import { LINK, PILL } from '@/utils/modernTheme';
import LoginScreen from '@/screens/auth/LoginScreen';
import RegisterScreen from '@/screens/auth/RegisterScreen';
import ForgotPasswordScreen from '@/screens/auth/ForgotPasswordScreen';
import HomeScreen from '@/screens/home/HomeScreen';
import { useNewBookingCount } from '@/hooks/useNewBookingCount';
import BookingsOrdersScreen from '@/screens/bookingsOrders/BookingsOrdersScreen';
import OrderDetailScreen from '@/screens/bookingsOrders/OrderDetailScreen';
import BookingDetailScreen from '@/screens/bookingsOrders/BookingDetailScreen';
import BusinessesScreen from '@/screens/business/BusinessesScreen';
import BusinessDetailScreen from '@/screens/business/BusinessDetailScreen';
import BusinessHoursScreen from '@/screens/business/BusinessHoursScreen';
import BusinessCalendarScreen from '@/screens/business/BusinessCalendarScreen';
import BusinessPhotosScreen from '@/screens/business/BusinessPhotosScreen';
import BusinessEditScreen from '@/screens/business/BusinessEditScreen';
import ServicesScreen from '@/screens/catalog/ServicesScreen';
import ServiceFormScreen from '@/screens/catalog/ServiceFormScreen';
import ServiceDetailScreen from '@/screens/catalog/ServiceDetailScreen';
import ProductsScreen from '@/screens/catalog/ProductsScreen';
import ProductFormScreen from '@/screens/catalog/ProductFormScreen';
import ProductDetailScreen from '@/screens/catalog/ProductDetailScreen';
import AllOffersScreen from '@/screens/catalog/AllOffersScreen';
import StockScreen from '@/screens/catalog/StockScreen';
import CouponsScreen from '@/screens/catalog/CouponsScreen';
import CouponFormScreen from '@/screens/catalog/CouponFormScreen';
import ReviewsScreen from '@/screens/reviews/ReviewsScreen';
import EarningsScreen from '@/screens/earnings/EarningsScreen';
import TodaysScheduleScreen from '@/screens/home/TodaysScheduleScreen';
import AttentionListScreen from '@/screens/home/AttentionListScreen';
import OpenOrdersScreen from '@/screens/home/OpenOrdersScreen';
import LowStockListScreen from '@/screens/home/LowStockListScreen';
import ProfileScreen from '@/screens/profile/ProfileScreen';
import NotificationsScreen from '@/screens/notifications/NotificationsScreen';
import BusinessCreateScreen from '@/screens/business/BusinessCreateScreen';
import SupportScreen from '@/screens/profile/SupportScreen';
import ProviderTermsScreen from '@/screens/legal/ProviderTermsScreen';
import TermsScreen from '@/screens/legal/TermsScreen';
import PrivacyPolicyScreen from '@/screens/legal/PrivacyPolicyScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<RootStackParamList>();

/** Screens available before login. */
export function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={ROUTES.LOGIN}>
      <Stack.Screen name={ROUTES.LOGIN} component={LoginScreen} />
      <Stack.Screen name={ROUTES.REGISTER} component={RegisterScreen} />
      <Stack.Screen name={ROUTES.FORGOT_PASSWORD} component={ForgotPasswordScreen} />
      <Stack.Screen name={ROUTES.PROVIDER_TERMS} component={ProviderTermsScreen} />
      <Stack.Screen name={ROUTES.TERMS} component={TermsScreen} />
      <Stack.Screen name={ROUTES.PRIVACY} component={PrivacyPolicyScreen} />
    </Stack.Navigator>
  );
}

/** Height of the tab bar's own content (icon pill + label), above the bottom inset. */
const TAB_CONTENT_HEIGHT = 64;

/** Tab icon with a soft blue pill behind it when active (same as the customer app). */
function tabIcon(Icon: LucideIcon) {
  return ({ color, focused }: { color: string; focused: boolean }) => (
    <View style={[styles.tabIconWrap, focused && { backgroundColor: PILL.blue.bg }]}>
      <Icon color={color} size={22} strokeWidth={focused ? 2.2 : 1.9} />
    </View>
  );
}

// Built once so React sees a stable icon renderer per tab.
const HomeTabIcon = tabIcon(Home);
const BookingsTabIcon = tabIcon(CalendarDays);
const BusinessesTabIcon = tabIcon(Store);
const ProfileTabIcon = tabIcon(User);

/**
 * Tab button with no press feedback (the default one shows an Android ripple /
 * dimming). Selection is still shown by the active icon + label colour.
 */
function TabBarButton(props: BottomTabBarButtonProps) {
  // Drop the default button's feedback-only props so they don't reach the native view.
  const rest: Record<string, unknown> = { ...props };
  ['children', 'android_ripple', 'pressColor', 'pressOpacity', 'hoverEffect'].forEach((k) => {
    delete rest[k];
  });
  return (
    <Pressable {...(rest as PressableProps)} android_ripple={null}>
      {props.children as React.ReactNode}
    </Pressable>
  );
}

/**
 * Bottom tabs — the 4 a provider reaches for constantly: Home, Bookings &
 * Orders, Businesses, Profile. Earnings and Offers are one tap away from
 * Home's quick cards; everything else from Profile's menu.
 */
function TabNavigator() {
  // New bookings waiting for the provider to confirm → red badge on the Bookings tab.
  const newBookings = useNewBookingCount();
  // The bar's height is fixed, and React Navigation puts the bottom inset (Android's navigation
  // buttons / the iPhone home indicator) INSIDE it — so the height must be the tab content
  // (TAB_CONTENT_HEIGHT) PLUS that inset, or the labels slide down behind the buttons.
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarButton: (props) => <TabBarButton {...props} />,
        tabBarActiveTintColor: LINK,
        tabBarInactiveTintColor: Color.textSecondary,
        tabBarStyle: {
          backgroundColor: Color.surface,
          borderTopColor: Color.border,
          height: TAB_CONTENT_HEIGHT + insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: FontWeight.semibold, marginTop: 4 },
      }}
    >
      <Tab.Screen
        name={ROUTES.HOME}
        component={HomeScreen}
        options={{ tabBarLabel: 'Home', tabBarIcon: HomeTabIcon }}
      />
      <Tab.Screen
        name={ROUTES.BOOKINGS_ORDERS}
        component={BookingsOrdersScreen}
        options={{
          // SERVICES-ONLY: product businesses disabled for launch — label was 'Bookings & Orders'; restore when products return
          tabBarLabel: 'Bookings',
          tabBarIcon: BookingsTabIcon,
          tabBarBadge: newBookings > 0 ? (newBookings > 99 ? '99+' : newBookings) : undefined,
          tabBarBadgeStyle: { backgroundColor: Color.error, color: Color.white, fontSize: 10, fontWeight: FontWeight.bold },
        }}
      />
      <Tab.Screen
        name={ROUTES.BUSINESSES}
        component={BusinessesScreen}
        options={{
          tabBarLabel: 'Businesses',
          tabBarIcon: BusinessesTabIcon,
        }}
      />
      <Tab.Screen
        name={ROUTES.PROFILE}
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ProfileTabIcon,
        }}
      />
    </Tab.Navigator>
  );
}

/** Screens available after login. */
export function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Color.background },
      }}
    >
      <Stack.Screen name={ROUTES.TABS} component={TabNavigator} />
      {/* Also reachable as a pushed screen (not just the bottom tab) — e.g. a
          single business's scoped Orders/Bookings list from its Manage grid. */}
      <Stack.Screen name={ROUTES.BOOKINGS_ORDERS} component={BookingsOrdersScreen} />
      <Stack.Screen name={ROUTES.ORDER_DETAIL} component={OrderDetailScreen} />
      <Stack.Screen name={ROUTES.BOOKING_DETAIL} component={BookingDetailScreen} />
      <Stack.Screen name={ROUTES.EARNINGS} component={EarningsScreen} />
      <Stack.Screen name={ROUTES.ALL_OFFERS} component={AllOffersScreen} />
      <Stack.Screen name={ROUTES.TODAYS_SCHEDULE} component={TodaysScheduleScreen} />
      <Stack.Screen name={ROUTES.ATTENTION_LIST} component={AttentionListScreen} />
      <Stack.Screen name={ROUTES.OPEN_ORDERS} component={OpenOrdersScreen} />
      <Stack.Screen name={ROUTES.LOW_STOCK_LIST} component={LowStockListScreen} />
      <Stack.Screen name={ROUTES.BUSINESS_DETAIL} component={BusinessDetailScreen} />
      <Stack.Screen name={ROUTES.BUSINESS_HOURS} component={BusinessHoursScreen} />
      <Stack.Screen name={ROUTES.BUSINESS_CALENDAR} component={BusinessCalendarScreen} />
      <Stack.Screen name={ROUTES.BUSINESS_PHOTOS} component={BusinessPhotosScreen} />
      <Stack.Screen name={ROUTES.BUSINESS_EDIT} component={BusinessEditScreen} />
      <Stack.Screen name={ROUTES.SERVICES} component={ServicesScreen} />
      <Stack.Screen name={ROUTES.SERVICE_FORM} component={ServiceFormScreen} />
      <Stack.Screen name={ROUTES.SERVICE_DETAIL} component={ServiceDetailScreen} />
      <Stack.Screen name={ROUTES.PRODUCTS} component={ProductsScreen} />
      <Stack.Screen name={ROUTES.PRODUCT_FORM} component={ProductFormScreen} />
      <Stack.Screen name={ROUTES.PRODUCT_DETAIL} component={ProductDetailScreen} />
      <Stack.Screen name={ROUTES.STOCK} component={StockScreen} />
      <Stack.Screen name={ROUTES.COUPONS} component={CouponsScreen} />
      <Stack.Screen name={ROUTES.COUPON_FORM} component={CouponFormScreen} />
      <Stack.Screen name={ROUTES.REVIEWS} component={ReviewsScreen} />
      <Stack.Screen name={ROUTES.NOTIFICATIONS} component={NotificationsScreen} />
      <Stack.Screen name={ROUTES.BUSINESS_CREATE} component={BusinessCreateScreen} />
      <Stack.Screen name={ROUTES.SUPPORT} component={SupportScreen} />
      <Stack.Screen name={ROUTES.PROVIDER_TERMS} component={ProviderTermsScreen} />
      <Stack.Screen name={ROUTES.TERMS} component={TermsScreen} />
      <Stack.Screen name={ROUTES.PRIVACY} component={PrivacyPolicyScreen} />
    </Stack.Navigator>
  );
}
