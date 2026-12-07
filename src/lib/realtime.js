export const realtime = {
  subscribe() {
    return {
      unsubscribe() {},
    }
  },
  on() {
    return () => {}
  },
}

export function subscribeRealtime() {
  return () => {}
}

