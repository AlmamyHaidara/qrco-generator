import { View, Image, Text } from "react-native";

export default function AppHeader() {
  return (
    <View
      style={{
        height: 60,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        backgroundColor: "#6366f1",
      }}
    >
      <Image
        source={require("../assets/images/logo-africa-scene.png")}
        style={{ width: 40, height: 40, resizeMode: "contain" }}
      />
      <Text
        style={{
          marginLeft: 12,
          color: "#fff",
          fontSize: 18,
          fontWeight: "600",
        }}
      >
        Africa Scene
      </Text>
    </View>
  );
}
