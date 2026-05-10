export type HandKeypoint = { x: number; y: number; z?: number; name?: string };

// 緩めのサムズアップ判定（疑わしければ反応させる）
export function isThumbsUpLoose(keypoints: HandKeypoint[]): boolean {
  if (!keypoints || keypoints.length < 21) return false;
  const get = (idx: number, alt: string) => keypoints[idx] ?? keypoints.find(k => k.name === alt);
  const THUMB_TIP = get(4, 'thumb_tip');
  const THUMB_IP = get(3, 'thumb_ip');
  const WRIST = get(0, 'wrist');
  const INDEX_PIP = get(6, 'index_finger_pip');
  const MIDDLE_PIP = get(10, 'middle_finger_pip');
  const RING_PIP = get(14, 'ring_finger_pip');
  const PINKY_PIP = get(18, 'pinky_finger_pip');
  if (!THUMB_TIP || !THUMB_IP || !WRIST || !INDEX_PIP || !MIDDLE_PIP || !RING_PIP || !PINKY_PIP) return false;

  const base = Math.hypot(WRIST.x - MIDDLE_PIP.x, WRIST.y - MIDDLE_PIP.y) || 1;
  const thumbLen = Math.hypot(THUMB_IP.x - THUMB_TIP.x, THUMB_IP.y - THUMB_TIP.y);
  const thumbUp = (THUMB_IP.y - THUMB_TIP.y) > 3; // やや緩めの上向き判定
  const thumbLong = (thumbLen / base) > 0.15; // 緩い長さ閾値

  const others = [INDEX_PIP, MIDDLE_PIP, RING_PIP, PINKY_PIP];
  const othersBelow = others.filter(p => (p!.y - THUMB_TIP.y) > -8).length >= 2; // 2本以上が親指先端と同等か下

  return thumbUp && (thumbLong || othersBelow);
}


