// App.js
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Alert,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Provider as PaperProvider,
  MD3DarkTheme,
  MD3LightTheme,
  IconButton,
  Button,
  TextInput as PaperInput,
  Switch,
  useTheme as usePaperTheme,
} from "react-native-paper";
import {
  NavigationContainer,
  DarkTheme as NavDarkTheme,
  DefaultTheme as NavDefaultTheme,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const { width, height } = Dimensions.get("window");

/* ---------------- storage cross-platform (web/local) ---------------- */
const storage = {
  async getItem(key) {
    try {
      if (Platform.OS === "web") return localStorage.getItem(key);
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key, value) {
    try {
      if (Platform.OS === "web") localStorage.setItem(key, value);
      else await AsyncStorage.setItem(key, value);
    } catch {}
  },
  async removeItem(key) {
    try {
      if (Platform.OS === "web") localStorage.removeItem(key);
      else await AsyncStorage.removeItem(key);
    } catch {}
  },
  async clear() {
    try {
      if (Platform.OS === "web") localStorage.clear();
      else await AsyncStorage.clear();
    } catch {}
  },
};

const normalizeCpf = (cpf = "") => cpf.replace(/\D/g, "");

/* ---------------- default profile ensure ---------------- */
async function ensureDefaultPerfil() {
  const raw = await storage.getItem("perfil");
  if (!raw) {
    const defaultPerfil = {
      nome: "Usuário Teste",
      cpf: "12345678900", // sem pontos
      email: "usuario@teste.com",
      senha: "1234",
    };
    await storage.setItem("perfil", JSON.stringify(defaultPerfil));
  }
}

/* ------------------- RG Screen ------------------- */
function RgScreen() {
  const scrollRef = useRef(null);
  const [pageIndex, setPageIndex] = useState(0);
  const theme = usePaperTheme();

  const images = [
    { uri: "https://i.imgur.com/3BEQktq.jpeg" }, // frente (usei i.imgur direto)
    { uri: "https://i.imgur.com/p1fYxE8.jpeg" }, // verso
    { uri: "https://i.imgur.com/s1xxu3N.jpeg" }, // qrcode
  ];
  const titles = ["Frente", "Verso", "QR Code"];

  const handleScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const page = Math.round(offsetX / width);
    setPageIndex(page);
  };

  const goToPage = (index) => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ x: index * width, animated: true });
      setPageIndex(index);
    }
  };

  const getColor = (i) => (i === pageIndex ? theme.colors.primary : "#999");

  return (
    <View style={[styles.fullContainer, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.onBackground }]}>
          {titles[pageIndex]}
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carouselContainer}
      >
        {images.map((img, idx) => (
          <View key={idx} style={styles.imageWrapper}>
            <Image
              source={{ uri: img.uri }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          </View>
        ))}
      </ScrollView>

      <View style={[styles.footerRow, { backgroundColor: theme.colors.surface }]}>
        <IconButton
          icon="account-box-outline"
          size={30}
          color={getColor(0)}
          onPress={() => goToPage(0)}
        />
        <IconButton
          icon="fingerprint"
          size={30}
          color={getColor(1)}
          onPress={() => goToPage(1)}
        />
        <IconButton
          icon="qrcode"
          size={30}
          color={getColor(2)}
          onPress={() => goToPage(2)}
        />
      </View>
    </View>
  );
}

/* ------------------- Profile Screen ------------------- */
function ProfileScreen() {
  const theme = usePaperTheme();
  const [perfil, setPerfil] = useState(null);
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    (async () => {
      await ensureDefaultPerfil();
      const raw = await storage.getItem("perfil");
      const p = raw ? JSON.parse(raw) : null;
      if (p) {
        setPerfil(p);
        setNome(p.nome || "");
        setCpf(p.cpf || "");
        setEmail(p.email || "");
      }
    })();
  }, []);

  const saveProfile = async () => {
    const updated = {
      nome: nome || perfil?.nome || "",
      cpf: normalizeCpf(cpf || perfil?.cpf || ""),
      email: email || perfil?.email || "",
      senha: perfil?.senha || "1234",
    };
    await storage.setItem("perfil", JSON.stringify(updated));
    setPerfil(updated);
    Alert.alert("Sucesso", "Perfil salvo!");
  };

  if (!perfil) return <Text style={{ color: theme.colors.onBackground, textAlign: "center" }}>Carregando...</Text>;

  return (
    <View style={[styles.screenCenter, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.pageTitle, { color: theme.colors.onBackground }]}>Perfil</Text>

      <PaperInput
        label="Nome"
        mode="outlined"
        value={nome}
        onChangeText={setNome}
        style={styles.input}
      />
      <PaperInput
        label="CPF"
        mode="outlined"
        value={cpf}
        onChangeText={(v) => setCpf(v)}
        style={styles.input}
      />
      <PaperInput
        label="Email"
        mode="outlined"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />

      <Button mode="contained" onPress={saveProfile} style={styles.button}>
        Salvar Perfil
      </Button>
    </View>
  );
}

/* ------------------- Settings Screen ------------------- */
function SettingsScreen({ toggleTheme, darkMode }) {
  const theme = usePaperTheme();
  const [showChange, setShowChange] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  const handleClearAll = async () => {
    await storage.clear();
    await ensureDefaultPerfil(); // recria perfil padrão
    Alert.alert("Sucesso", "Dados apagados (perfil padrão recriado).");
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword.length < 4) {
      Alert.alert("Erro", "Senha deve ter ao menos 4 caracteres.");
      return;
    }
    const raw = await storage.getItem("perfil");
    const p = raw ? JSON.parse(raw) : null;
    if (!p) {
      Alert.alert("Erro", "Perfil não encontrado.");
      return;
    }
    p.senha = newPassword;
    await storage.setItem("perfil", JSON.stringify(p));
    setNewPassword("");
    setShowChange(false);
    Alert.alert("Sucesso", "Senha alterada.");
  };

  return (
    <View style={[styles.screenCenter, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.pageTitle, { color: theme.colors.onBackground }]}>Configurações</Text>

      <View style={styles.rowBetween}>
        <Text style={{ color: theme.colors.onBackground }}>Modo Escuro</Text>
        <Switch value={darkMode} onValueChange={toggleTheme} />
      </View>

      <Button mode="outlined" onPress={() => setShowChange((s) => !s)} style={styles.button}>
        Alterar Senha
      </Button>

      {showChange && (
        <>
          <PaperInput
            label="Nova senha"
            mode="outlined"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            style={styles.input}
          />
          <Button mode="contained" onPress={handleChangePassword} style={styles.button}>
            Confirmar nova senha
          </Button>
        </>
      )}

      <Button mode="text" onPress={handleClearAll} style={styles.button}>
        Limpar Dados
      </Button>
    </View>
  );
}

/* ------------------- Login Screen ------------------- */
function LoginScreen({ navigation }) {
  const theme = usePaperTheme();
  const [cpfInput, setCpfInput] = useState("");
  const [senhaInput, setSenhaInput] = useState("");

  useEffect(() => {
    (async () => {
      await ensureDefaultPerfil(); // garante que perfil exista antes do login
    })();
  }, []);

  const handleLogin = async () => {
    const raw = await storage.getItem("perfil");
    const perfil = raw ? JSON.parse(raw) : null;
    if (!perfil) {
      Alert.alert("Erro", "Nenhum perfil cadastrado.");
      return;
    }

    if (normalizeCpf(cpfInput) === normalizeCpf(perfil.cpf) && senhaInput === perfil.senha) {
      navigation.replace("HomeTabs", { userCpf: perfil.cpf });
    } else {
      Alert.alert("Erro", "CPF ou senha inválidos.");
    }
  };

  return (
    <View style={[styles.screenCenter, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.pageTitle, { color: theme.colors.onBackground }]}>Login</Text>

      <PaperInput
        label="CPF"
        mode="outlined"
        value={cpfInput}
        onChangeText={setCpfInput}
        style={styles.input}
        keyboardType="numeric"
      />
      <PaperInput
        label="Senha"
        mode="outlined"
        value={senhaInput}
        onChangeText={setSenhaInput}
        secureTextEntry
        style={styles.input}
      />

      <Button mode="contained" onPress={handleLogin} style={styles.button}>
        Entrar
      </Button>

      <Text style={{ color: theme.colors.onBackground, marginTop: 12 }}>
        Usuário padrão: <Text style={{ fontWeight: "bold" }}>12345678900</Text> / senha <Text style={{ fontWeight: "bold" }}>1234</Text>
      </Text>
    </View>
  );
}

/* ------------------- Tabs wrapper ------------------- */
function HomeTabs({ toggleTheme, darkMode }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size }) => {
          let iconName = "home";
          if (route.name === "RG") iconName = "card-account-details";
          else if (route.name === "Perfil") iconName = "account";
          else if (route.name === "Config") iconName = "cog";
          return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#007AFF",
        tabBarInactiveTintColor: "gray",
      })}
    >
      <Tab.Screen name="RG" component={RgScreen} />
      <Tab.Screen name="Perfil" component={ProfileScreen} />
      <Tab.Screen name="Config">
        {() => <SettingsScreen toggleTheme={toggleTheme} darkMode={darkMode} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

/* ------------------- App principal ------------------- */
export default function App() {
  const [darkMode, setDarkMode] = useState(false);

  const customPaperDark = {
    ...MD3DarkTheme,
    colors: {
      ...MD3DarkTheme.colors,
      background: "#121212",
      surface: "#1E1E1E",
      onBackground: "#FFFFFF",
      text: "#FFFFFF",
    },
  };
  const paperTheme = darkMode ? customPaperDark : MD3LightTheme;

  const customNavDark = {
    ...NavDarkTheme,
    colors: { ...NavDarkTheme.colors, background: "#121212", text: "#ffffff" },
  };
  const navTheme = darkMode ? customNavDark : NavDefaultTheme;

  return (
    <PaperProvider theme={paperTheme}>
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="HomeTabs">
            {(props) => <HomeTabs {...props} toggleTheme={() => setDarkMode((p) => !p)} darkMode={darkMode} />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}

/* ------------------- Estilos ------------------- */
const styles = StyleSheet.create({
  fullContainer: { flex: 1 },
  header: { marginTop: 40, paddingHorizontal: 16, alignItems: "center" },
  headerTitle: { fontSize: 20, fontWeight: "600" },
  carouselContainer: { alignItems: "center" },
  imageWrapper: { width, height: height * 0.85, justifyContent: "center", alignItems: "center" },
  fullImage: { width: width * 0.98, height: height * 0.82, backgroundColor: "#fff" },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    paddingVertical: 4,
  },

  screenCenter: { flex: 1, justifyContent: "center", alignItems: "center", padding: 16 },
  pageTitle: { fontSize: 24, fontWeight: "700", marginBottom: 12 },
  input: { width: "92%", marginBottom: 12 },
  button: { width: "92%", marginTop: 6 },
  rowBetween: { width: "92%", flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
});
