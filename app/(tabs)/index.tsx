import * as Application from 'expo-application';
import React, { useState,useEffect  } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ActivityIndicator

} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import QRCode from 'react-native-qrcode-svg';
import { ScanLine, QrCode, ArrowLeft, RefreshCw } from 'lucide-react-native';
import {  collection,
  addDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
  Timestamp,
  doc,
  updateDoc,
  arrayUnion } from 'firebase/firestore';
import {db} from "@/config/firebaseConfig";
import {getUniqueDeviceId} from "@/config/deviceIdManager";

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [mode, setMode] = useState<'menu' | 'scanner' | 'generator'>('menu');
  const [generatedValue, setGeneratedValue] = useState<string>('2025');
  const [isLoading, setIsLoading] = useState(false);

  const [deviceId, setDeviceId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDeviceId() {
      const id = await getUniqueDeviceId();
      setDeviceId(id);
    }
    fetchDeviceId().then(r => r);
  }, []);

  if (!deviceId || !permission) return <View />;


  if (!permission) return <View />;

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = 'QR-';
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
    if (isLoading) return; // Empêche un nouveau scan pendant le chargement

    setScanned(true); // Gèle la caméra
    setIsLoading(true); // Active le loader

    try {
      if (!deviceId) return;
      const startOfToday = getStartOfToday();

      // Logique Firebase existante...
      const codesRef = collection(db, "codes");
      const validCodesQuery = query(codesRef, where("value", "==", data));
      const validCodesSnapshot = await getDocs(validCodesQuery);

      if (validCodesSnapshot.empty) {
        alert(`🚫 Code invalide ou non reconnu : ${data}`);
        setIsLoading(false); // Désactive le loader
        return;
      }

      const validCodeDocRef = validCodesSnapshot.docs[0].ref;

      const scansQuery = query(
        collection(db, "scans"),
        where("deviceId", "==", deviceId),
        where("content", "==", data),
        where("timestamp", ">=", Timestamp.fromDate(startOfToday))
      );
      const scansSnapshot = await getDocs(scansQuery);

      if (!scansSnapshot.empty) {
        alert("🚫 Limite atteinte : Vous avez déjà scanné ce code aujourd'hui. Réessayez demain après minuit.");
        setIsLoading(false); // Désactive le loader
        return;
      }

      await updateDoc(validCodeDocRef, {
        usedBy: arrayUnion(deviceId)
      });
      await addDoc(collection(db, "scans"), {
        content: data,
        deviceId: deviceId,
        timestamp: serverTimestamp(),
      });

      alert(`✅ Succès : Code ${data} validé et enregistré !`);

    } catch (error) {
      console.error("Erreur Firebase:", error);
      alert("Erreur lors de la vérification Firebase.");
    } finally {
      setIsLoading(false); // S'assure que le loader se désactive même en cas d'erreur
    }
  };


  if (mode === 'menu') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.header}>
          <Text style={styles.title}>QR Studio</Text>
          <Text style={styles.subtitle}>Que souhaitez-vous faire ?</Text>
        </View>

        <View style={styles.cards}>
          <TouchableOpacity
            style={styles.card}
            onPress={() => setMode('scanner')}
            activeOpacity={0.7}
          >
            <View style={[styles.icon, { backgroundColor: '#f0f0ff' }]}>
              <ScanLine size={28} color="#6366f1" />
            </View>
            <Text style={styles.cardTitle}>Scanner</Text>
            <Text style={styles.cardDesc}>Lire un code QR</Text>
          </TouchableOpacity>

          {/*
           <TouchableOpacity
            style={styles.card}
            onPress={() => setMode('generator')}
            activeOpacity={0.7}
          >
            <View style={[styles.icon, { backgroundColor: '#faf5ff' }]}>
              <QrCode size={28} color="#a855f7" />
            </View>
            <Text style={styles.cardTitle}>Generer</Text>
            <Text style={styles.cardDesc}>Creer un QR code</Text>
          </TouchableOpacity>
          */}
        </View>
      </SafeAreaView>
    );
  }

 if (mode === 'generator') {
    return (
       <SafeAreaView style={styles.container}>
        <TouchableOpacity style={styles.back} onPress={() => setMode('menu')}>
          <ArrowLeft size={24} color="#1f2937" />
        </TouchableOpacity>

        <View style={styles.center}>
          <Text style={styles.pageTitle}>Votre QR Code</Text>

          <View style={styles.qrBox}>
            <QRCode value={generatedValue} size={200} color="#1f2937" />
          </View>

          <Text style={styles.qrLabel}>Contenu : {generatedValue}</Text>

          <TouchableOpacity
            style={[styles.rescan, { marginTop: 40, backgroundColor: '#a855f7' }]}
            onPress={generateRandomCode}
          >
            <RefreshCw size={18} color="#fff" />
            <Text style={styles.rescanText}>Changer le code</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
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

      <TouchableOpacity style={styles.backFloat} onPress={() => setMode('menu')}>
        <ArrowLeft size={24} color="#fff" />
      </TouchableOpacity>

       {isLoading ? (
           <View style={styles.loaderContainer}>
             <ActivityIndicator size="large" color="#fff" />
             <Text style={styles.rescanText}>Vérification en cours...</Text>
         </View>
       ) : (
         scanned && (
           <TouchableOpacity style={styles.rescan} onPress={() => setScanned(false)}>
             <RefreshCw size={18} color="#fff" />
             <Text style={styles.rescanText}>Scanner a nouveau</Text>
           </TouchableOpacity>
         )
       )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fafafa',
    padding: 24,
  },
  header: {
    marginTop: 60,
    marginBottom: 48,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1f2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 8,
  },
  cards: {
    flexDirection: 'row',
    gap: 16,
  },
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1f2937',
  },
  cardDesc: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 4,
  },
  back: {
    position: 'absolute',
    top: 60,
    left: 24,
    zIndex: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 32,
  },
  qrBox: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  qrLabel: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 20,
  },
  full: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayTop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  overlayMiddle: {
    flexDirection: 'row',
    height: 240,
  },
  overlaySide: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  scanArea: {
    width: 240,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 16,
  },
  backFloat: {
    position: 'absolute',
    top: 60,
    left: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 12,
    borderRadius: 50,
  },
  rescan: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#6366f1',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 50,
  },
  rescanText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  loaderContainer: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 50,
  },
});