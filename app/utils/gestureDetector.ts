// サムズアップ（親指を立てる）の緩め判定
// MediaPipe Hands の 21 keypoints を想定

export type HandKeypoint = { x: number; y: number; z?: number; name?: string };

export function isThumbsUpLoose(keypoints: HandKeypoint[]): boolean {
  if (!keypoints || keypoints.length < 21) return false;

  const get = (idx: number, alt: string) => keypoints[idx] ?? keypoints.find(k => k.name === alt);

  const THUMB_TIP = get(4, 'thumb_tip');
  const THUMB_IP = get(3, 'thumb_ip');
  const INDEX_PIP = get(6, 'index_finger_pip');
  const MIDDLE_PIP = get(10, 'middle_finger_pip');
  const RING_PIP = get(14, 'ring_finger_pip');
  const PINKY_PIP = get(18, 'pinky_finger_pip');
  const WRIST = get(0, 'wrist');

  if (!THUMB_TIP || !THUMB_IP || !INDEX_PIP || !MIDDLE_PIP || !RING_PIP || !PINKY_PIP || !WRIST) {
    return false;
  }

  // 親指が上方向（yの差が一定以上）かつ、手首からのスケールで長さが十分
  const base = Math.hypot(WRIST.x - MIDDLE_PIP.x, WRIST.y - MIDDLE_PIP.y) || 1;
  const thumbLen = Math.hypot(THUMB_IP.x - THUMB_TIP.x, THUMB_IP.y - THUMB_TIP.y);
  const thumbUp = (THUMB_IP.y - THUMB_TIP.y) > 4; // やや緩め
  const thumbLong = (thumbLen / base) > 0.18; // 緩い閾値

  // 他指PIPが親指先端より下にある（曲がっている/握っている）ことを緩く判定
  const othersBelow = [INDEX_PIP, MIDDLE_PIP, RING_PIP, PINKY_PIP]
    .filter(Boolean)
    .map(p => (p as HandKeypoint).y - THUMB_TIP.y)
    .filter(dy => dy > -6).length >= 2; // 2本以上が近い/下側にいればOK（かなり緩い）

  return thumbUp && thumbLong && othersBelow;
}


