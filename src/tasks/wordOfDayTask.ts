// src/tasks/wordOfDayTask.ts
import * as TaskManager from 'expo-task-manager';
import { WORD_OF_DAY_NOTIFICATION_TASK_NAME, triggerWordOfDayNotificationTask } from '../notifications/scheduleWordOfDay';

// Define the background task
TaskManager.defineTask(WORD_OF_DAY_NOTIFICATION_TASK_NAME, async () => {
    console.log('Running wordOfDayNotificationTask');
    // Call the function to schedule the notification
    await triggerWordOfDayNotificationTask();
});

console.log('Word of Day Notification Task registered.');
