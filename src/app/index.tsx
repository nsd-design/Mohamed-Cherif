import { Redirect } from 'expo-router';

/**
 * Point d'entrée : redirige vers l'authentification.
 * La session réelle (jetons secure-store) déterminera à terme Auth vs App.
 */
export default function Index() {
  return <Redirect href="/(auth)/connexion" />;
}
