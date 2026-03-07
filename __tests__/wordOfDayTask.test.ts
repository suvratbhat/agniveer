// __tests__/wordOfDayTask.test.ts
import * as TaskManager from 'expo-task-manager';
import { WORD_OF_DAY_NOTIFICATION_TASK_NAME, triggerWordOfDayNotificationTask } from '../src/notifications/scheduleWordOfDay'; // Import the function to be tested
import '../src/tasks/wordOfDayTask'; // Import the file that defines the task

// Mocking Expo TaskManager
jest.mock('expo-task-manager', () => ({
    defineTask: jest.fn(),
}));

// Mocking the notification scheduling function that the task depends on
jest.mock('../src/notifications/scheduleWordOfDay', () => ({
    WORD_OF_DAY_NOTIFICATION_TASK_NAME: 'wordOfDayNotificationTask', // Ensure the name matches
    triggerWordOfDayNotificationTask: jest.fn(),
    // We don't need to mock requestNotificationPermissions or scheduleWordOfDayNotification directly here
    // as we are testing the task definition and its invocation of triggerWordOfDayNotificationTask.
}));

describe('wordOfDayTask', () => {
    // Test Case 1: Task Registration
    test('should define the word of day notification task', () => {
        // Ensure that TaskManager.defineTask was called exactly once
        expect(TaskManager.defineTask).toHaveBeenCalledTimes(1);

        // Check if it was called with the correct task name and a function
        expect(TaskManager.defineTask).toHaveBeenCalledWith(
            WORD_OF_DAY_NOTIFICATION_TASK_NAME, // Expected task name
            expect.any(Function) // Expected to be a function (the task handler)
        );
    });

    // Test Case 2: Task Execution - Verifying the handler calls the notification function
    test('the task handler should call triggerWordOfDayNotificationTask when executed', async () => {
        // Get the defined task handler function from the mock
        const defineTaskMock = TaskManager.defineTask as jest.Mock;
        const taskHandler = defineTaskMock.mock.calls[0][1]; // The second argument to defineTask is the handler

        // Simulate the task handler execution
        await taskHandler();

        // Expect that triggerWordOfDayNotificationTask was called
        expect(triggerWordOfDayNotificationTask).toHaveBeenCalledTimes(1);
    });

    // Test Case 3: Task Execution - Error handling (if any)
    // In this simple case, the task handler just calls another function.
    // If the handler itself had complex logic or error handling, we'd test it here.
    // For example, if it caught errors from triggerWordOfDayNotificationTask,
    // we would mock triggerWordOfDayNotificationTask to reject and check if the handler catches it.
    test('task handler should not throw an error if triggerWordOfDayNotificationTask is called', async () => {
        // Mock triggerWordOfDayNotificationTask to resolve normally
        (triggerWordOfDayNotificationTask as jest.Mock).mockResolvedValue(undefined);

        const defineTaskMock = TaskManager.defineTask as jest.Mock;
        const taskHandler = defineTaskMock.mock.calls[0][1];

        // We expect this call not to throw an error. Jest's expect(promise).not.toThrow() handles this.
        await expect(taskHandler()).resolves.not.toThrow();
        expect(triggerWordOfDayNotificationTask).toHaveBeenCalledTimes(1);
    });
});
