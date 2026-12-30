(() => {
  const { FluxDispatcher, React, ReactNative } = vendetta.metro.common;
  const { useProxy } = vendetta.storage;
  const { FormSection, FormInput, FormRow, FormSwitchRow } = vendetta.ui.components.Forms;
  const storage = vendetta.plugin.storage;
  const assetManager = vendetta.metro.findByProps("getAssetIds");

  const defaults = {
    name: "The Red Night",
    details: "The Red Night",
    state: "",
    url: "https://twitch.tv/discord",
    appId: "1054951789318909972",
    largeImage: "https://cdn.discordapp.com/attachments/1489530396457828364/1587794075577225337/Red_Night_600x600_animated.gif?ex=6b363bf7&is=6b34ea77&hm=f2f8ad73514f5695091e58cd1173a71777e6dabfe3c09a91eb8afd9bc00f43b8&",
    largeText: "",
    smallImage: "",
    smallText: "",
    timeEnabled: false,
    start: 0,
    label1: "Discord",
    link1: "https://discord.gg/RfgPK6XcK7",
    label2: "",
    link2: "",
  };
  Object.keys(defaults).forEach((key) => {
    if (storage[key] === undefined) storage[key] = defaults[key];
  });

  let running = false;
  let version = 0;
  let timer;

  const send = (activity) =>
    FluxDispatcher.dispatch({
      type: "LOCAL_ACTIVITY_UPDATE",
      activity,
      pid: 1608,
      socketId: "PurpleStatus",
    });

  // يحول رابط الصورة إلى صيغة يقبلها Discord
  const image = (value) => {
    const key = value.trim();
    if (!key) return Promise.resolve(undefined);
    try {
      return Promise.resolve(assetManager.fetchAssetIds(storage.appId.trim(), [key]))
        .then((ids) => ids[0])
        .catch(() => undefined);
    } catch (e) {
      return Promise.resolve(undefined);
    }
  };

  const apply = () => {
    if (!running) return Promise.resolve();
    const current = ++version;
    return Promise.all([image(storage.largeImage), image(storage.smallImage)]).then((images) => {
      if (!running || current !== version) return;

      const activity = {
        name: storage.name || "Streaming",
        type: 1,
        url: storage.url.trim(),
        application_id: storage.appId.trim(),
        flags: 1,
      };
      if (storage.details) activity.details = storage.details;
      if (storage.state) activity.state = storage.state;

      if (images[0] || images[1]) {
        activity.assets = {};
        if (images[0]) {
          activity.assets.large_image = images[0];
          if (storage.largeText) activity.assets.large_text = storage.largeText;
        }
        if (images[1]) {
          activity.assets.small_image = images[1];
          if (storage.smallText) activity.assets.small_text = storage.smallText;
        }
      }

      if (storage.timeEnabled) activity.timestamps = { start: storage.start };

      const buttons = [
        [storage.label1, storage.link1],
        [storage.label2, storage.link2],
      ].filter((b) => b[0] && b[1]);
      if (buttons.length) {
        activity.buttons = buttons.map((b) => b[0]);
        activity.metadata = { button_urls: buttons.map((b) => b[1].trim()) };
      }

      send(activity);
    });
  };

  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(apply, 3000);
  };

  const input = (title, key, placeholder) =>
    React.createElement(FormInput, {
      key,
      title,
      placeholder,
      value: storage[key],
      onChange: (text) => {
        storage[key] = text;
      },
    });

  const section = (title, ...children) =>
    React.createElement(FormSection, { title }, ...children);

  const button = (label, onPress) => React.createElement(FormRow, { label, onPress });

  function Settings() {
    useProxy(storage);
    return React.createElement(
      ReactNative.ScrollView,
      { contentContainerStyle: { paddingBottom: 60 } },
      button("✅ تطبيق التغييرات", apply),
      section(
        "الأساسيات",
        input("الاسم", "name", "اسم النشاط"),
        input("السطر الأول", "details", "Details"),
        input("السطر الثاني", "state", "State"),
        input("رابط البث", "url", "https://twitch.tv/name"),
        input("Application ID", "appId", "ID")
      ),
      section(
        "الصور",
        input("رابط الصورة الكبيرة", "largeImage", "https://..."),
        input("نص الصورة الكبيرة", "largeText", "اختياري"),
        input("رابط الصورة الصغيرة", "smallImage", "https://..."),
        input("نص الصورة الصغيرة", "smallText", "اختياري")
      ),
      section(
        "الوقت",
        React.createElement(FormSwitchRow, {
          label: "تفعيل عداد الوقت",
          value: storage.timeEnabled,
          onValueChange: (on) => {
            storage.timeEnabled = on;
            if (on && !storage.start) storage.start = Date.now();
            apply();
          },
        }),
        button("تصفير العداد", () => {
          storage.start = Date.now();
          apply();
        })
      ),
      section(
        "الأزرار",
        input("اسم الزر 1", "label1", "اختياري"),
        input("رابط الزر 1", "link1", "https://..."),
        input("اسم الزر 2", "label2", "اختياري"),
        input("رابط الزر 2", "link2", "https://...")
      )
    );
  }

  return {
    onLoad() {
      running = true;
      FluxDispatcher.subscribe("CONNECTION_OPEN", later);
      later();
    },
    onUnload() {
      running = false;
      clearTimeout(timer);
      FluxDispatcher.unsubscribe("CONNECTION_OPEN", later);
      send(null);
    },
    settings: Settings,
  };
})()
