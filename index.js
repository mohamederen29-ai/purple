(() => {
  const { FluxDispatcher } = vendetta.metro.common;

  // عدّل هذه القيم كما تريد
  const NAME = "The Red Night";
  const DETAILS = "The Red Night";
  const STREAM_URL = "https://twitch.tv/discord"; // رابط Twitch أو YouTube
  const APP_ID = "1054951789318909972";

  const send = (activity) =>
    FluxDispatcher.dispatch({
      type: "LOCAL_ACTIVITY_UPDATE",
      activity,
      pid: 1608,
      socketId: "PurpleStatus",
    });

  const start = () =>
    send({
      name: NAME,
      details: DETAILS,
      type: 1, // Streaming
      url: STREAM_URL,
      application_id: APP_ID,
      flags: 1,
    });

  let timer;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(start, 3000);
  };

  return {
    onLoad() {
      FluxDispatcher.subscribe("CONNECTION_OPEN", later);
      later();
    },
    onUnload() {
      clearTimeout(timer);
      FluxDispatcher.unsubscribe("CONNECTION_OPEN", later);
      send(null);
    },
  };
})()
