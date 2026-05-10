import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

export const BACKGROUND_TASK_NAME = 'BACKGROUND_CAMERA_TASK';

TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
  try {
    // ここでバックグラウンド処理（例：センサー/位置/サーバ同期など）
    // カメラの継続使用はiOS制約上常時は不可。将来の要件に応じ、短時間処理や通知トリガを検討。
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (e) {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundTask() {
  await BackgroundFetch.registerTaskAsync(BACKGROUND_TASK_NAME, {
    minimumInterval: 15 * 60, // 15分（iOSではシステム裁量）
    stopOnTerminate: false,
    startOnBoot: true,
  });
}

export async function unregisterBackgroundTask() {
  if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME)) {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_TASK_NAME);
  }
}


