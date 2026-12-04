import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { ShoppingList } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function syncShoppingReminders(lists: ShoppingList[], accountId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('shopping', {
      name: 'Shopping reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const expected = new Map(lists.filter(list => list.next_shopping_on).map(list => [list.id, list]));
  for (const notification of scheduled) {
    const data = notification.content.data;
    if (data?.kind !== 'shopping' || data?.accountId !== accountId) continue;
    const current = expected.get(String(data.listId));
    if (!current || current.next_shopping_on !== data.date) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    } else {
      expected.delete(current.id);
    }
  }

  for (const list of expected.values()) {
    const shoppingDate = list.next_shopping_on!;
    const reminder = new Date(`${shoppingDate}T18:00:00`);
    reminder.setDate(reminder.getDate() - 1);
    if (reminder.getTime() <= Date.now()) {
      reminder.setTime(new Date(`${shoppingDate}T09:00:00`).getTime());
    }
    if (reminder.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Shopping together soon',
        body: `${list.name} is ready to review. Open your list and start shopping when you are ready.`,
        data: {kind: 'shopping', accountId, listId: list.id, date: shoppingDate},
      },
      trigger: {type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder, channelId: Platform.OS === 'android' ? 'shopping' : undefined},
    });
  }
}

export async function clearShoppingReminders(accountId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const notification of scheduled) {
    if (notification.content.data?.kind === 'shopping' && notification.content.data?.accountId === accountId) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
  }
}
