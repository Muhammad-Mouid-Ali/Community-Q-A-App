export const theme = {
  token: {
    colorPrimary: '#0F766E', colorInfo: '#0F766E', colorSuccess: '#15803D',
    colorWarning: '#D97706', colorError: '#DC2626', colorLink: '#0F766E',
    colorBgLayout: '#F6F7F5', colorBgContainer: '#FFFFFF', colorBorder: '#D9DEDA',
    colorBorderSecondary: '#E4E7E4', colorText: '#18201D', colorTextSecondary: '#5B6661',
    fontFamily: "Inter, system-ui, sans-serif", fontSize: 14,
    borderRadius: 10, borderRadiusLG: 14, borderRadiusSM: 6, controlHeight: 40,
  },
  components: {
    Layout: { headerBg: '#FFFFFF', siderBg: '#FFFFFF', bodyBg: '#F6F7F5' },
    Button: { primaryShadow: 'none', fontWeight: 600 },
    Tag: { defaultBg: '#E6F4F1', defaultColor: '#115E59' },
    Card: { paddingLG: 24 },
    Badge: { colorError: '#DC2626' },
    // The left menu: soft-teal pill for the active page, as in the design.
    Menu: {
      itemSelectedBg: '#E6F4F1',
      itemSelectedColor: '#0F766E',
      itemHoverBg: '#EEF0EE',
      itemBorderRadius: 10,
      itemHeight: 42,
      collapsedWidth: 56,
    },
    Segmented: { itemSelectedBg: '#FFFFFF', trackBg: '#EEF0EE', trackPadding: 4 },
  },
};
