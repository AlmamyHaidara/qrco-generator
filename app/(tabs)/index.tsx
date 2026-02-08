import { getUniqueDeviceId } from "@/config/deviceIdManager";
import { db } from "@/config/firebaseConfig";
import { CameraView, useCameraPermissions } from "expo-camera";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  Timestamp,
  where,
} from "firebase/firestore";
import { ArrowLeft, Camera, RefreshCw, ScanLine } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import "react-native-get-random-values";

const PRIMARY_YELLOW = "#facc15";
const DARK = "#1f2937";
const GRAY = "#6b7280";
const LIGHT = "#fafafa";

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [mode, setMode] = useState<"menu" | "scanner" | "generator">("menu");
  const [generatedValue, setGeneratedValue] = useState<string>("2025");
  const [isLoading, setIsLoading] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDeviceId() {
      const id = await getUniqueDeviceId();
      setDeviceId(id);
    }
    fetchDeviceId();
  }, []);

  if (!permission?.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <View style={[styles.icon, { backgroundColor: PRIMARY_YELLOW }]}>
            <Camera size={32} color={DARK} />
          </View>
          <Text style={styles.pageTitle}>Accès Caméra Requis</Text>
          <Text style={styles.subtitleCenter}>
            Nous avons besoin d'accéder à votre caméra pour scanner les QR
            codes.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={requestPermission}
          >
            <Text style={styles.primaryButtonText}>Demander la permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!deviceId || !permission) return <View />;

  const generateRandomCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "QR-";
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedValue(result);
  };

  const getStartOfToday = (): Date => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  };

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (isLoading) return;
    setScanned(true);
    setIsLoading(true);

    try {
      const startOfToday = getStartOfToday();

      const codesRef = collection(db, "codes");
      const validCodesQuery = query(codesRef, where("value", "==", data));
      const validCodesSnapshot = await getDocs(validCodesQuery);

      if (validCodesSnapshot.empty) {
        alert(`🚫 Code invalide : ${data}`);
        return;
      }

      const scansQuery = query(
        collection(db, "scans"),
        where("deviceId", "==", deviceId),
        where("content", "==", data),
        where("timestamp", ">=", Timestamp.fromDate(startOfToday)),
      );

      const scansSnapshot = await getDocs(scansQuery);

      if (!scansSnapshot.empty) {
        alert("🚫 Code déjà scanné aujourd'hui.");
        return;
      }

      await addDoc(collection(db, "scans"), {
        content: data,
        deviceId,
        timestamp: serverTimestamp(),
      });

      alert(`✅ Code ${data} validé avec succès`);
    } finally {
      setIsLoading(false);
    }
  };

  if (mode === "menu") {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.header}>
          <Image
            source={require("../../assets/logo-africa-scene.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Africa Scene Check</Text>
          <Text style={styles.subtitle}>
            Scanner les accès événementiels Africa Scene
          </Text>
        </View>

        <TouchableOpacity
          style={styles.card}
          onPress={() => setMode("scanner")}
        >
          <View style={[styles.icon, { backgroundColor: PRIMARY_YELLOW }]}>
            <ScanLine size={28} color={DARK} />
          </View>
          <Text style={styles.cardTitle}>Scanner</Text>
          <Text style={styles.cardDesc}>Vérifier un QR Code</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.full}>
      <CameraView
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={styles.overlay}>
        <View style={styles.overlayTop} />
        <View style={styles.overlayMiddle}>
          <View style={styles.overlaySide} />
          <View style={styles.scanArea} />
          <View style={styles.overlaySide} />
        </View>
        <View style={styles.overlayTop} />
      </View>

      <TouchableOpacity
        style={styles.backFloat}
        onPress={() => setMode("menu")}
      >
        <ArrowLeft size={24} color={PRIMARY_YELLOW} />
      </TouchableOpacity>

      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={PRIMARY_YELLOW} />
          <Text style={styles.loaderText}>Vérification...</Text>
        </View>
      ) : (
        scanned && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScanned(false)}
          >
            <RefreshCw size={18} color={PRIMARY_YELLOW} />
            <Text style={styles.primaryButtonText}>Scanner à nouveau</Text>
          </TouchableOpacity>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 24,
  },

  header: {
    alignItems: "center",
    marginTop: 40,
    marginBottom: 48,
  },

  logo: {
    width: 110,
    height: 110,
    marginBottom: 12,
  },

  title: {
    fontSize: 26,
    fontWeight: "700",
    color: DARK,
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },

  card: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",

    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },

  icon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: DARK,
  },

  cardDesc: {
    fontSize: 14,
    color: "#9CA3AF",
    marginTop: 4,
  },

  primaryButton: {
    position: "absolute",
    bottom: 80,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: DARK,
    paddingVertical: 14,
    paddingHorizontal: 26,
    borderRadius: 50,
  },
  primaryButtonText: {
    color: PRIMARY_YELLOW,
    fontWeight: "700",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayTop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  overlayMiddle: {
    flexDirection: "row",
    height: 240,
  },
  overlaySide: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  scanArea: {
    width: 240,
    borderWidth: 3,
    borderColor: PRIMARY_YELLOW,
    borderRadius: 20,
  },

  loaderContainer: {
    position: "absolute",
    bottom: 80,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: DARK,
    paddingVertical: 14,
    paddingHorizontal: 26,
    borderRadius: 50,
  },
  loaderText: {
    color: PRIMARY_YELLOW,
    fontWeight: "600",
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 32,
  },
  backFloat: {
    position: "absolute",
    top: 60,
    left: 24,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 12,
    borderRadius: 50,
  },
  full: {
    flex: 1,
  },
  subtitleCenter: {
    textAlign: "center",
    color: GRAY,
    marginBottom: 24,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: LIGHT,
//        paddingHorizontal: 24,

//   },
//   header: {
//     alignItems: "center",
//     paddingTop: 40,
//     paddingBottom: 24,
//     paddingHorizontal: 20,
//   },
//   title: { fontSize: 26, fontWeight: "700", color: "#1f2937", marginBottom: 4 },
//   logo: {
//     width: 110,
//     height: 110,
//     marginBottom: 12,
//   },
//   subtitle: {
//     fontSize: 14,
//     color: "#6b7280",
//     textAlign: "center",
//     lineHeight: 20,
//   },
//   subtitleCenter: {
//     textAlign: "center",
//     color: GRAY,
//     marginBottom: 24,
//   },
//   center: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   icon: {
//     width: "100%",
//     height: 56,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   card: {
//     backgroundColor: "#fff",
//     borderRadius: 24,
//     padding: 24,
//     shadowColor: "#000",
//     shadowOpacity: 0.08,
//     shadowRadius: 12,
//     elevation: 4,
//   },
//   cardTitle: {
//     fontSize: 18,
//     fontWeight: "700",
//     color: DARK,
//   },
//   cardDesc: {
//     color: GRAY,
//     marginTop: 6,
//   },
//   primaryButton: {
//     position: "absolute",
//     bottom: 80,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 8,
//     backgroundColor: DARK,
//     paddingVertical: 14,
//     paddingHorizontal: 26,
//     borderRadius: 50,
//   },
//   primaryButtonText: {
//     color: PRIMARY_YELLOW,
//     fontWeight: "700",
//   },
//   full: {
//     flex: 1,
//   },
//   overlay: {
//     ...StyleSheet.absoluteFillObject,
//   },
//   overlayTop: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.7)",
//   },
//   overlayMiddle: {
//     flexDirection: "row",
//     height: 240,
//   },
//   overlaySide: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.7)",
//   },
//   scanArea: {
//     width: 240,
//     borderWidth: 3,
//     borderColor: PRIMARY_YELLOW,
//     borderRadius: 20,
//   },
//   backFloat: {
//     position: "absolute",
//     top: 60,
//     left: 24,
//     backgroundColor: "rgba(0,0,0,0.6)",
//     padding: 12,
//     borderRadius: 50,
//   },
//   loaderContainer: {
//     position: "absolute",
//     bottom: 80,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 10,
//     backgroundColor: DARK,
//     paddingVertical: 14,
//     paddingHorizontal: 26,
//     borderRadius: 50,
//   },
//   loaderText: {
//     color: PRIMARY_YELLOW,
//     fontWeight: "600",
//   },
//   pageTitle: {
//     fontSize: 24,
//     fontWeight: "700",
//     color: "#1f2937",
//     marginBottom: 32,
//   },
// });
