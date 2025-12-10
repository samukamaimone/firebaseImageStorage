import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Button, Image, FlatList, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db, storage } from './firebaseConfig';

interface Post {
  id: string;
  imagemUrl: string;
  legenda: string;
}

export default function App() {
  const [imagem, setImagem] = useState<string | null>(null);
  const [textoLegenda, setTextoLegenda] = useState('');
  const [listaPosts, setListaPosts] = useState<Post[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'atividade01'), orderBy('dataCriacao', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dadosPosts: Post[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        dadosPosts.push({
          id: doc.id,
          imagemUrl: data.imagemUrl,
          legenda: data.legenda,
        });
      });
      setListaPosts(dadosPosts);
    });
    return () => unsubscribe();
  }, []);

  const escolherImagem = async () => {
    let resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!resultado.canceled) {
      setImagem(resultado.assets[0].uri);
    }
  };

  const enviarImagemFirebase = async () => {
    if (!imagem) return '';
    
    const response = await fetch(imagem);
    const blob = await response.blob();
    const nomeArquivo = new Date().getTime() + '.jpg';
    const storageRef = ref(storage, 'atividade01/' + nomeArquivo);

    await uploadBytes(storageRef, blob);
    return await getDownloadURL(storageRef);
  };

  const criarPost = async () => {
    if (!imagem || !textoLegenda) return;

    setCarregando(true);
    try {
      const urlDaImagem = await enviarImagemFirebase();
      
      await addDoc(collection(db, 'atividade01'), {
        imagemUrl: urlDaImagem,
        legenda: textoLegenda,
        dataCriacao: new Date().toISOString()
      });

      setImagem(null);
      setTextoLegenda('');
      Alert.alert('Post enviado!');
    } catch (erro) {
      console.log(erro);
      Alert.alert('Falha ao enviar post.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.areaInput}>
        <Button title="Escolher Foto" onPress={escolherImagem} />
        
        {imagem && <Image source={{ uri: imagem }} style={styles.imagemPreview} />}
        
        <TextInput
          placeholder="Escreva uma legenda..."
          value={textoLegenda}
          onChangeText={setTextoLegenda}
          style={styles.input}
        />

        {carregando ? (
          <ActivityIndicator size="large" color="#0000ff" />
        ) : (
          <Button 
            title="Publicar" 
            onPress={criarPost} 
            disabled={!imagem || !textoLegenda} 
          />
        )}
      </View>

      <FlatList
        data={listaPosts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.itemPost}>
            <Image source={{ uri: item.imagemUrl }} style={styles.imagemPost} />
            <Text style={styles.textoLegenda}>{item.legenda}</Text>
          </View>
        )}
        style={styles.lista}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
  },
  areaInput: {
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    paddingBottom: 20,
  },
  input: {
    borderWidth: 1,
    padding: 10,
    marginVertical: 10,
  },
  imagemPreview: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
    marginVertical: 10,
  },
  lista: {
    flex: 1,
  },
  itemPost: {
    marginBottom: 20,
    backgroundColor: '#f9f9f9',
    padding: 10,
  },
  imagemPost: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  textoLegenda: {
    marginTop: 10,
    fontSize: 16,
  },
});