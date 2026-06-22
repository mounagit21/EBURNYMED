import React, { useState, useEffect, useRef, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Modal, Dimensions, Animated, PanResponder, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Audio, Video } from "expo-av";
import { useRoute, useNavigation } from "@react-navigation/native";
import { File, Directory, Paths } from "expo-file-system";
import * as FileSystemLegacy from "expo-file-system/legacy";
import axios from "axios";
import * as Sharing from "expo-sharing";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import ApiService from "../services/api";
import { useAuth } from "../contexts/AuthContext";

interface Conversation {
  id: number;
  other_id: number;
  other_name: string;
  other_photo?: string;
  other_role: string;
  last_message?: string;
  last_time?: string;
  is_online?: boolean;
  last_seen?: string;
}

interface Message {
  id: number;
  sender_id: number;
  text: string;
  created_at: string;
  sender_name?: string;
  sender_photo?: string;
  type?: string;
  media_url?: string;
  file_name?: string;
  file_type?: string;
  status?: "sent" | "delivered" | "read" | "sending" | "failed";
  is_downloaded?: boolean;
}

interface Contact {
  id: number;
  name: string;
  phone: string;
  photo?: string;
}

export default function MessagesScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState<Conversation | null>(null);
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  
  const recordingRef = useRef<any>(null);
  
  const [isTyping, setIsTyping] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [callType, setCallType] = useState<"voice" | "video" | null>(null);
  const [incomingCall, setIncomingCall] = useState(false);
  const [incomingCallInfo, setIncomingCallInfo] = useState<{name: string; type: "voice" | "video"} | null>(null);
  const [activeCall, setActiveCall] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [showRecordingUI, setShowRecordingUI] = useState(false);
  const [recordingSlide, setRecordingSlide] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;
  
  const [playingMessageId, setPlayingMessageId] = useState<number | null>(null);
  const playerRef = useRef<any>(null);
  
  const [viewModal, setViewModal] = useState(false);
  const [viewingMedia, setViewingMedia] = useState<Message | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const contacts: Contact[] = [];

  useEffect(() => {
    const parent = navigation.getParent();
    if (activeChat) {
      if (parent) {
        parent.setOptions({ tabBarStyle: { display: "none" }, tabBarVisible: false });
      }
    } else {
      if (parent) {
        parent.setOptions({ tabBarStyle: { display: "flex", height: 60, paddingBottom: 8, paddingTop: 8 }, tabBarVisible: true });
      }
    }
    return () => {
      if (parent) {
        parent.setOptions({ tabBarStyle: { display: "flex", height: 60, paddingBottom: 8, paddingTop: 8 }, tabBarVisible: true });
      }
    };
  }, [navigation, activeChat]);

  useEffect(() => {
    if (!route.params?.doctorId && !activeChat) {
      loadConversations();
    }
  }, []);

  useEffect(() => {
    const doctorId = route.params?.doctorId;
    if (doctorId) {
      const doctorName = route.params.doctorName || "Médecin";
      const newConv: Conversation = {
        id: Date.now(),
        other_id: Number(doctorId),
        other_name: doctorName,
        other_role: "medecin",
        is_online: Math.random() > 0.5,
        last_seen: new Date(Date.now() - Math.random() * 3600000 * 5).toISOString(),
      };
      setActiveChat(newConv);
      loadMessages(newConv);
    }
  }, [route.params?.doctorId]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
      recordingTimerRef.current = interval;
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (activeCall) {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeCall]);

  useEffect(() => {
    return () => {
      if (playerRef.current) {
        playerRef.current.stopAsync();
        playerRef.current.unloadAsync();
        playerRef.current = null;
      }
      if (recordingRef.current) {
        try {
          recordingRef.current.stopAndUnloadAsync();
        } catch (e) {}
        recordingRef.current = null;
      }
    };
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        if (isRecording) {
          setRecordingSlide(gestureState.dx);
          slideAnim.setValue(gestureState.dx);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (isRecording) {
          if (gestureState.dx < -100) {
            handleCancelRecording();
          } else {
            slideAnim.setValue(0);
            setRecordingSlide(0);
          }
        }
      },
    })
  ).current;

  const handleBackToList = () => {
    setActiveChat(null);
    setMessages([]);
    loadConversations();
  };

  const loadConversations = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getConversations();
      setConversations(data.map((conv: any) => ({
        ...conv,
        is_online: conv.is_online ?? Math.random() > 0.5,
        last_seen: conv.last_seen || new Date(Date.now() - Math.random() * 3600000 * 24).toISOString(),
      })));
    } catch (error) {
      console.error("Error loading conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (conv: Conversation) => {
    try {
      const data = await ApiService.getMessages(conv.other_id);
      setMessages(data.map((msg: any, idx: number) => ({
        ...msg,
        status: idx < data.length - 2 ? "read" : (Math.random() > 0.5 ? "read" : "delivered"),
      })));
    } catch (error) {
      console.error("Error loading messages:", error);
    }
  };

  const handleOpenChat = async (conv: Conversation) => {
    setActiveChat(conv);
    await loadMessages(conv);
  };

  const handleViewPatientHealth = () => {
    if (!activeChat || user?.role !== "medecin" || activeChat.other_role !== "patient") return;
    navigation.navigate("PatientHealthRecord", {
      patientId: activeChat.other_id,
      patientName: activeChat.other_name,
      patientPhoto: activeChat.other_photo,
    });
  };

  const canViewPatientHealth =
    user?.role === "medecin" && activeChat?.other_role === "patient";

  const handleSendMessage = async () => {
    if (!messageText.trim() || !activeChat) return;
    setSending(true);
    try {
      await ApiService.sendMessage(activeChat.other_id, messageText.trim());
      setMessageText("");
      await loadMessages(activeChat);
      setTimeout(() => {
        setMessages((prev) => prev.map((m, i) => i === prev.length - 1 ? { ...m, status: "delivered" } : m));
      }, 1000);
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    if (days === 1) return "Hier";
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  };

  const formatLastSeen = (dateStr?: string) => {
    if (!dateStr) return "Hors ligne";
    const date = new Date(dateStr);
    return `Vu à ${date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit"})}`;
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStartRecording = async () => {
    if (isRecording) return;
    
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission requise", "L'accès au microphone est nécessaire pour l'enregistrement vocal.");
        return;
      }
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordingDuration(0);
      setShowRecordingUI(true);
    } catch (error) {
      console.error("Error starting recording:", error);
      setIsRecording(false);
    }
  };

  const handleStopRecording = async () => {
    if (!isRecording || !recordingRef.current) return;
    
    try {
      setIsRecording(false);
      setShowRecordingUI(false);
      
      const recording = recordingRef.current;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      recordingRef.current = null;
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });
      
      if (uri && activeChat && recordingDuration > 1) {
        const tempId = Date.now();
        
        const newMsg: Message = {
          id: tempId,
          sender_id: Number(user?.id),
          text: `Message vocal (${formatDuration(recordingDuration)})`,
          created_at: new Date().toISOString(),
          type: "voice",
          media_url: uri,
          status: "sending",
        };
        setMessages((prev) => [...prev, newMsg]);
        
        try {
          console.log("Uploading voice message, URI:", uri);
          const uploadResult = await ApiService.uploadMedia(uri, "voice");
          console.log("Upload success:", uploadResult.url);
          await ApiService.sendMessage(
            activeChat.other_id,
            `Message vocal (${formatDuration(recordingDuration)})`,
            "voice",
            uploadResult.url,
            undefined,
            "audio/m4a"
          );
          
          setMessages((prev) => prev.map(m => 
            m.id === tempId ? { ...m, media_url: uploadResult.url, status: "sent" } : m
          ));
        } catch (error) {
          console.error("Error sending voice message:", error);
          setMessages((prev) => prev.map(m => 
            m.id === tempId ? { ...m, status: "failed" } : m
          ));
        }
      }
      
      setRecordingDuration(0);
      slideAnim.setValue(0);
      setRecordingSlide(0);
    } catch (error) {
      console.error("Error stopping recording:", error);
      setRecordingDuration(0);
      slideAnim.setValue(0);
      setRecordingSlide(0);
    }
  };

  const handleCancelRecording = () => {
    setIsRecording(false);
    setShowRecordingUI(false);
    setRecordingDuration(0);
    slideAnim.setValue(0);
    setRecordingSlide(0);
  };

  const handlePlayVoice = async (msg: Message) => {
    if (!msg.media_url) return;
    
    try {
      if (playingMessageId === msg.id && playerRef.current) {
        await playerRef.current.stopAsync();
        await playerRef.current.unloadAsync();
        playerRef.current = null;
        setPlayingMessageId(null);
        return;
      }
      
      if (playerRef.current) {
        await playerRef.current.stopAsync();
        await playerRef.current.unloadAsync();
        playerRef.current = null;
      }
      
      const { sound } = await Audio.Sound.createAsync(
        { uri: msg.media_url },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) {
            setPlayingMessageId(null);
            playerRef.current = null;
          }
        }
      );
      
      playerRef.current = sound;
      setPlayingMessageId(msg.id);
    } catch (error) {
      console.error("Error playing voice message:", error);
      Alert.alert("Erreur", "Impossible de lire le message vocal.");
    }
  };

  const handlePickImage = async () => {
    setShowAddMenu(false);
    
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      console.log("Permission status:", status);
      
      if (status !== "granted") {
        Alert.alert("Permission requise", "Veuillez autoriser l'accès à la galerie.");
        return;
      }
      
      console.log("Opening picker...");
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        quality: 0.8,
      });
      console.log("Picker finished, canceled:", result.canceled);

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const tempId = Date.now();
        const isVideo = asset.type === "video";
        
        const tempMsg: Message = {
          id: tempId,
          sender_id: Number(user?.id),
          text: isVideo ? "Video" : "Photo",
          created_at: new Date().toISOString(),
          type: isVideo ? "video" : "image",
          media_url: asset.uri,
          status: "sending",
        };
        setMessages((prev) => [...prev, tempMsg]);

        try {
          let mediaUri: string;
          
          if (asset.base64) {
            console.log("Using base64 from ImagePicker, length:", asset.base64.length);
            mediaUri = `data:${asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg')};base64,${asset.base64}`;
          } else {
            console.log("Reading file from:", asset.uri);
            const base64Data = await FileSystemLegacy.readAsStringAsync(asset.uri, {
              encoding: "base64",
            });
            console.log("Base64 data length:", base64Data.length);
            const mimeType = isVideo 
              ? (asset.fileName?.endsWith('.mp4') ? 'video/mp4' : 'video/quicktime')
              : (asset.mimeType || 'image/jpeg');
            mediaUri = `data:${mimeType};base64,${base64Data}`;
          }
          
          console.log("Uploading media...");
          const uploadResult = await ApiService.uploadMedia(mediaUri, isVideo ? "video" : "image");
          console.log("Upload successful:", uploadResult);
          const serverUrl = uploadResult.url;
          
          if (!activeChat) {
            console.error("No active chat!");
            throw new Error("Aucune conversation sélectionnée");
          }
          
          await ApiService.sendMessage(
            activeChat.other_id,
            isVideo ? "Video" : "Photo",
            isVideo ? "video" : "image",
            serverUrl
          );
          
          setMessages((prev) => prev.map(m => 
            m.id === tempId ? { ...m, media_url: serverUrl, status: "sent" } : m
          ));
        } catch (uploadError: any) {
          console.error("Error uploading:", uploadError.message);
          setMessages((prev) => prev.map(m => 
            m.id === tempId ? { ...m, status: "failed" } : m
          ));
          Alert.alert("Erreur", uploadError.message || "Impossible d'envoyer le fichier");
        }
      }
    } catch (error: any) {
      console.error("Error picking image:", error);
      Alert.alert("Erreur", error.message || "Erreur");
    }
  };

  const handlePickDocument = async () => {
    setShowAddMenu(false);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/msword", "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
        copyToCacheDirectory: true,
      });

      console.log("Document picker result:", !result.canceled ? "selected" : "canceled");

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const fileName = asset.name || "Document";
      const extension = fileName.split(".").pop()?.toLowerCase() || "";
      const mimeType = extension === "pdf" 
        ? "application/pdf" 
        : extension === "doc" || extension === "docx"
          ? "application/msword"
          : "application/octet-stream";

      console.log("Selected document:", fileName, "URI:", asset.uri);

      const tempId = Date.now();
      
      const tempMsg: Message = {
        id: tempId,
        sender_id: Number(user?.id),
        text: fileName,
        created_at: new Date().toISOString(),
        type: "document",
        media_url: asset.uri,
        file_name: fileName,
        file_type: mimeType,
        status: "sending",
      };
      setMessages((prev) => [...prev, tempMsg]);

      try {
        console.log("Reading document...");
        const base64Data = await FileSystemLegacy.readAsStringAsync(asset.uri, {
          encoding: "base64",
        });
        console.log("Document base64 length:", base64Data.length);
        const mediaUri = `data:${mimeType};base64,${base64Data}`;
        
        console.log("Uploading document...");
        const uploadResult = await ApiService.uploadMedia(mediaUri, "document");
        console.log("Document upload result:", uploadResult);
        const serverUrl = uploadResult.url;
        
        if (!activeChat) {
          throw new Error("Aucune conversation sélectionnée");
        }
        
        await ApiService.sendMessage(
          activeChat.other_id,
          fileName,
          "document",
          serverUrl,
          fileName,
          mimeType
        );
        
        setMessages((prev) => prev.map(m => 
          m.id === tempId ? { ...m, media_url: serverUrl, status: "sent" } : m
        ));
      } catch (uploadError: any) {
        console.error("Error uploading document:", uploadError.message);
        setMessages((prev) => prev.map(m => 
          m.id === tempId ? { ...m, status: "failed" } : m
        ));
        Alert.alert("Erreur", uploadError.message || "Impossible d'envoyer le document");
      }
    } catch (error: any) {
      console.error("Error picking document:", error.message);
      Alert.alert("Erreur", error.message || "Impossible de sélectionner le document.");
    }
  };

  const handleDownloadMedia = async (msg: Message) => {
    if (!msg.media_url || msg.is_downloaded) return;
    
    setDownloadingId(msg.id);
    try {
      setMessages(prev => prev.map(m => 
        m.id === msg.id ? { ...m, is_downloaded: true } : m
      ));
    } catch (error) {
      console.error("Error downloading media:", error);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleViewMedia = (msg: Message) => {
    if (!msg.media_url) return;
    setViewingMedia(msg);
    setViewModal(true);
  };

  const handleShareContact = () => {
    setShowAddMenu(false);
    if (contacts.length > 0) {
      const contact = contacts[0];
      const newMsg: Message = {
        id: Date.now(),
        sender_id: Number(user?.id),
        text: `Contact: ${contact.name}`,
        created_at: new Date().toISOString(),
        type: "contact",
        status: "sent",
      };
      setMessages((prev) => [...prev, newMsg]);
    } else {
      Alert.alert("Info", "Aucun contact à partager");
    }
  };

  const handleVoiceCall = () => {
    setCallType("voice");
    setShowCallModal(true);
    setTimeout(() => {
      setShowCallModal(false);
      setActiveCall(true);
      setCallDuration(0);
    }, 1500);
  };

  const handleVideoCall = () => {
    setCallType("video");
    setShowCallModal(true);
    setTimeout(() => {
      setShowCallModal(false);
      setActiveCall(true);
      setCallDuration(0);
    }, 1500);
  };

  const handleEndCall = () => {
    setActiveCall(false);
    setCallDuration(0);
    setIsMuted(false);
    setIsVideoOff(false);
  };

  const handleAcceptCall = () => {
    setIncomingCall(false);
    setActiveCall(true);
    setCallDuration(0);
  };

  const handleDeclineCall = () => {
    setIncomingCall(false);
    setIncomingCallInfo(null);
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "read":
        return "#E11D48";
      case "delivered":
        return "#666";
      default:
        return "#999";
    }
  };

  const renderMessageStatus = (status?: string) => {
    if (!status) return null;
    switch (status) {
      case "sent":
        return <Text style={[styles.messageStatus, { color: "#999" }]}> ✓</Text>;
      case "delivered":
        return <Text style={[styles.messageStatus, { color: "#666" }]}> ✓✓</Text>;
      case "read":
        return <Text style={[styles.messageStatus, { color: "#E11D48" }]}> ✓✓</Text>;
      default:
        return null;
    }
  };

  const renderMessageContent = (msg: Message) => {
    const isMe = Number(msg.sender_id) === Number(user?.id);
    const isDownloaded = msg.is_downloaded;
    
    if (msg.type === "image" && msg.media_url) {
      return (
        <TouchableOpacity onPress={() => handleViewMedia(msg)} activeOpacity={0.8}>
          <View>
            <Image 
              source={{ uri: msg.media_url }} 
              style={[styles.mediaImage, !isDownloaded && !isMe && styles.blurImage]} 
            />
            {!isDownloaded && !isMe && (
              <TouchableOpacity 
                style={styles.downloadButton} 
                onPress={() => handleDownloadMedia(msg)}
              >
                <ActivityIndicator size="small" color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      );
    }

    if (msg.type === "video" && msg.media_url) {
      return (
        <TouchableOpacity 
          style={styles.videoContainer} 
          onPress={() => handleViewMedia(msg)}
          activeOpacity={0.8}
        >
          {isDownloaded || isMe ? (
            <View style={styles.videoPreviewContainer}>
              <Image source={{ uri: msg.media_url }} style={styles.videoThumbnail} />
              <View style={styles.playButtonOverlay}>
                <Ionicons name="play" size={30} color="#fff" />
              </View>
            </View>
          ) : (
            <View style={styles.videoPlaceholder}>
              <Ionicons name="videocam" size={40} color="#E11D48" />
              <Text style={styles.videoText}>Vidéo</Text>
            </View>
          )}
          {(!isDownloaded && !isMe) && (
            <TouchableOpacity 
              style={styles.downloadButtonSmall} 
              onPress={() => handleDownloadMedia(msg)}
            >
              {downloadingId === msg.id ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="download" size={18} color="#fff" />
              )}
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      );
    }

    if (msg.type === "document") {
      const fileName = msg.file_name || msg.text || "Document";
      const isPdf = fileName.toLowerCase().endsWith(".pdf");
      const isWord = fileName.toLowerCase().endsWith(".doc") || fileName.toLowerCase().endsWith(".docx");
      
      const handleOpenDocument = () => {
        if (!msg.media_url) return;
        setViewingMedia(msg);
        setViewModal(true);
      };
      
      return (
        <TouchableOpacity 
          style={[styles.documentContainer, isMe ? styles.myDocumentContainer : styles.otherDocumentContainer]}
          onPress={handleOpenDocument}
          activeOpacity={0.7}
        >
          <View style={[styles.documentIcon, isPdf ? styles.pdfIcon : styles.wordIcon]}>
            <Ionicons name={isPdf ? "document-text" : "document"} size={24} color="#fff" />
          </View>
          <View style={styles.documentInfo}>
            <Text style={[styles.documentName, isMe && styles.myMessageText]} numberOfLines={2}>
              {fileName}
            </Text>
            <Text style={[styles.documentType, isMe && styles.myDocumentType]}>
              {isPdf ? "PDF" : isWord ? "Word" : "Document"} • Appuyer pour ouvrir
            </Text>
          </View>
        </TouchableOpacity>
      );
    }

    if (msg.type === "voice") {
      const isPlaying = playingMessageId === msg.id;
      return (
        <TouchableOpacity 
          style={styles.voiceContainer}
          onPress={() => handlePlayVoice(msg)}
          disabled={!msg.media_url}
        >
          <View style={[styles.playButton, isPlaying && styles.playButtonActive]}>
            <Ionicons 
              name={isPlaying ? "pause" : "play"} 
              size={18} 
              color={isMe ? "#fff" : "#E11D48"} 
            />
          </View>
          <View style={styles.voiceWaveform}>
            <View style={[styles.waveformBar, styles.waveformBarActive]} />
            <View style={[styles.waveformBar, styles.waveformBarActive]} />
            <View style={[styles.waveformBar, styles.waveformBarActive]} />
            <View style={[styles.waveformBar, styles.waveformBarActive]} />
            <View style={[styles.waveformBar, styles.waveformBarActive]} />
          </View>
          <Text style={[styles.voiceDuration, isMe && styles.myMessageText]}>
            {msg.text.replace("Message vocal ", "")}
          </Text>
        </TouchableOpacity>
      );
    }

    if (msg.type === "contact") {
      return (
        <View style={styles.contactContainer}>
          <Ionicons name="person" size={20} color="#E11D48" />
          <Text style={[styles.messageText, isMe && styles.myMessageText]}>{msg.text}</Text>
        </View>
      );
    }

    return <Text style={[styles.messageText, isMe && styles.myMessageText]}>{msg.text}</Text>;
  };

  if (activeCall) {
    return (
      <View style={styles.callContainer}>
        <View style={styles.callHeader}>
          <Text style={styles.callName}>{activeChat?.other_name}</Text>
          <Text style={styles.callDuration}>{formatDuration(callDuration)}</Text>
        </View>
        <View style={styles.callActions}>
          <TouchableOpacity style={styles.callButton} onPress={() => setIsMuted(!isMuted)}>
            <Ionicons name={isMuted ? "mic-off" : "mic"} size={28} color="#fff" />
          </TouchableOpacity>
          {callType === "video" && (
            <TouchableOpacity style={styles.callButton} onPress={() => setIsVideoOff(!isVideoOff)}>
              <Ionicons name={isVideoOff ? "videocam-off" : "videocam"} size={28} color="#fff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.callButton, styles.endCallButton]} onPress={handleEndCall}>
            <Ionicons name="call" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (incomingCall) {
    return (
      <View style={styles.incomingCallContainer}>
        <Text style={styles.incomingName}>{incomingCallInfo?.name}</Text>
        <Text style={styles.incomingType}>{incomingCallInfo?.type === "video" ? "Appel vidéo" : "Appel vocal"}</Text>
        <View style={styles.incomingActions}>
          <TouchableOpacity style={styles.declineButton} onPress={handleDeclineCall}>
            <Ionicons name="call" size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.acceptButton} onPress={handleAcceptCall}>
            <Ionicons name="call" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (showCallModal) {
    return (
      <View style={styles.callingContainer}>
        <ActivityIndicator size="large" color="#E11D48" />
        <Text style={styles.callingText}>
          {callType === "video" ? "Appel vidéo en cours..." : "Appel vocal en cours..."}
        </Text>
        <Text style={styles.callingName}>Appel de {activeChat?.other_name}</Text>
      </View>
    );
  }

  if (activeChat && activeChat.other_id) {
    return (
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <Modal visible={showAddMenu} transparent animationType="fade" onRequestClose={() => setShowAddMenu(false)}>
          <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={() => setShowAddMenu(false)}>
            <View style={styles.addMenu}>
              <TouchableOpacity style={styles.menuItem} onPress={handlePickImage}>
                <View style={styles.menuIconContainer}>
                  <Ionicons name="image" size={24} color="#fff" />
                </View>
                <Text style={styles.menuText}>Photo/Vidéo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={handlePickDocument}>
                <View style={styles.menuIconContainer}>
                  <Ionicons name="document" size={24} color="#fff" />
                </View>
                <Text style={styles.menuText}>Document</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={handleShareContact}>
                <View style={styles.menuIconContainer}>
                  <Ionicons name="person" size={24} color="#fff" />
                </View>
                <Text style={styles.menuText}>Contact</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {showRecordingUI && (
          <View style={styles.recordingOverlay}>
            <View style={styles.recordingContainer}>
              <View style={styles.recordingInfo}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingText}>Enregistrement: {formatDuration(recordingDuration)}</Text>
              </View>
              <View style={styles.recordingSlideHint}>
                <Text style={styles.slideHintText}>← Glisser pour annuler</Text>
              </View>
              <Animated.View 
                style={[
                  styles.recordingSlideZone,
                  { transform: [{ translateX: slideAnim }] }
                ]}
              >
                <View style={styles.slideZoneInner}>
                  <Text style={styles.releaseText}>Relâcher pour envoyer</Text>
                </View>
              </Animated.View>
            </View>
          </View>
        )}

        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={handleBackToList} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <View style={styles.avatarContainer}>
            {activeChat.other_photo ? (
              <Image source={{ uri: activeChat.other_photo }} style={styles.chatAvatar} />
            ) : (
              <View style={styles.chatAvatarPlaceholder}>
                <Text style={styles.chatAvatarText}>{activeChat.other_name?.charAt(0) || "?"}</Text>
              </View>
            )}
            {activeChat.is_online && <View style={styles.onlineIndicator} />}
          </View>
          <View style={styles.chatInfo}>
            <Text style={styles.chatName}>{activeChat.other_name}</Text>
            {isTyping ? (
              <Text style={styles.typingText}>écrit...</Text>
            ) : activeChat.is_online ? (
              <Text style={styles.onlineText}>En ligne</Text>
            ) : (
              <Text style={styles.offlineText}>{formatLastSeen(activeChat.last_seen)}</Text>
            )}
          </View>
          <View style={styles.headerActions}>
            {canViewPatientHealth && (
              <TouchableOpacity
                onPress={handleViewPatientHealth}
                style={styles.healthRecordButton}
                accessibilityLabel="Voir le carnet de santé du patient"
              >
                <Ionicons name="medkit" size={20} color="#E11D48" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleVoiceCall} style={styles.headerButton}>
              <Ionicons name="call" size={22} color="#333" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleVideoCall} style={styles.headerButton}>
              <Ionicons name="videocam" size={22} color="#333" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.messagesList} keyboardShouldPersistTaps="handled">
          {messages.length === 0 ? (
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatText}>Aucun message</Text>
            </View>
          ) : (
            messages.map((msg) => {
              const isMe = Number(msg.sender_id) === Number(user?.id);
              return (
                <View key={msg.id} style={[styles.message, isMe ? styles.myMessage : styles.otherMessage]}>
                  {renderMessageContent(msg)}
                  <View style={styles.messageFooter}>
                    <Text style={[styles.messageTime, isMe && styles.myMessageTime]}>
                      {formatTime(msg.created_at)}
                    </Text>
                    {isMe && renderMessageStatus(msg.status)}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowAddMenu(true)}>
            <Ionicons name="add" size={24} color="#666" />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            value={messageText}
            onChangeText={setMessageText}
            placeholder="Écrire un message..."
            placeholderTextColor="#999"
            multiline={false}
            autoCapitalize="sentences"
            autoCorrect={true}
            textAlignVertical="top"
          />
          {messageText.trim() ? (
            <TouchableOpacity 
              style={[styles.sendButton, sending && styles.sendButtonDisabled]} 
              onPress={handleSendMessage}
              disabled={sending || !messageText.trim()}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="send" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.micButton}
              onPressIn={handleStartRecording}
              onPressOut={handleStopRecording}
              delayLongPress={500}
            >
              <Ionicons name="mic" size={24} color="#666" />
            </TouchableOpacity>
          )}
        </View>

        <Modal visible={viewModal} transparent animationType="fade" onRequestClose={() => setViewModal(false)}>
          <View style={styles.viewMediaModal}>
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setViewModal(false)}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
            {viewingMedia?.type === "image" && (
              <Image source={{ uri: viewingMedia.media_url }} style={styles.fullImage} resizeMode="contain" />
            )}
            {viewingMedia?.type === "video" && (
              <View style={styles.videoPlayerContainer}>
                <Video
                  source={{ uri: viewingMedia.media_url }}
                  style={styles.fullVideo}
                  useNativeControls
                  resizeMode="contain"
                  shouldPlay
                />
              </View>
            )}
            {viewingMedia?.type === "document" && (
              <View style={styles.documentViewerCentered}>
                <View style={styles.documentIconLarge}>
                  <Ionicons name="document-text" size={50} color="#fff" />
                </View>
                <Text style={styles.documentNamePreview}>{viewingMedia.file_name || "Document"}</Text>
                <Text style={styles.documentViewerText}>Appuyez pour ouvrir le document</Text>
                <TouchableOpacity 
                  style={styles.openDocumentButton}
                  onPress={() => {
                    if (viewingMedia.media_url) {
                      Linking.openURL(viewingMedia.media_url).catch(() => {
                        Alert.alert("Erreur", "Impossible d'ouvrir le document");
                      });
                    }
                  }}
                >
                  <Text style={styles.openDocumentText}>Ouvrir le document</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Modal>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E11D48" />
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Aucune conversation</Text>
        </View>
      ) : (
        <ScrollView style={styles.list}>
          {conversations.map((conv) => (
            <TouchableOpacity 
              key={conv.id} 
              style={styles.conversationItem} 
              onPress={() => handleOpenChat(conv)}
            >
              <View style={styles.convAvatarContainer}>
                {conv.other_photo ? (
                  <Image source={{ uri: conv.other_photo }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>{conv.other_name?.charAt(0) || "?"}</Text>
                  </View>
                )}
                {conv.is_online && <View style={styles.onlineIndicatorList} />}
              </View>
              <View style={styles.convInfo}>
                <View style={styles.convHeader}>
                  <Text style={styles.convName}>{conv.other_name}</Text>
                  <Text style={styles.convTime}>{formatTime(conv.last_time)}</Text>
                </View>
                <Text style={styles.convLastMsg} numberOfLines={1}>
                  {conv.last_message || "Aucun message"}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", color: "#1a1a1a" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 50 },
  emptyText: { fontSize: 16, color: "#666" },
  list: { padding: 16 },
  conversationItem: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  avatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  convAvatarContainer: { position: "relative" },
  onlineIndicatorList: { position: "absolute", bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: "#22c55e", borderWidth: 2, borderColor: "#fff" },
  convInfo: { flex: 1, marginLeft: 12 },
  convHeader: { flexDirection: "row", justifyContent: "space-between" },
  convName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  convTime: { fontSize: 12, color: "#999" },
  convLastMsg: { fontSize: 14, color: "#666", marginTop: 4 },
  chatHeader: { flexDirection: "row", alignItems: "center", padding: 16, paddingTop: 50, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#eee" },
  backButton: { marginRight: 12 },
  chatAvatar: { width: 40, height: 40, borderRadius: 20 },
  chatAvatarPlaceholder: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  chatAvatarText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  avatarContainer: { position: "relative" },
  onlineIndicator: { position: "absolute", bottom: 0, right: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: "#22c55e", borderWidth: 2, borderColor: "#fff" },
  chatInfo: { marginLeft: 12, flex: 1 },
  chatName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  chatStatus: { fontSize: 12, color: "#666" },
  onlineText: { fontSize: 12, color: "#22c55e" },
  offlineText: { fontSize: 12, color: "#999" },
  typingText: { fontSize: 12, color: "#E11D48", fontStyle: "italic" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  headerButton: { padding: 8 },
  healthRecordButton: {
    padding: 8,
    backgroundColor: "#FFF1F2",
    borderRadius: 8,
    marginRight: 4,
  },
  messagesList: { flex: 1, padding: 16 },
  emptyChat: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 50 },
  emptyChatText: { fontSize: 14, color: "#999" },
  message: { padding: 12, borderRadius: 16, marginBottom: 8, maxWidth: "80%" },
  myMessage: { backgroundColor: "#E11D48", alignSelf: "flex-end" },
  otherMessage: { backgroundColor: "#fff", alignSelf: "flex-start" },
  messageText: { fontSize: 14, color: "#333" },
  myMessageText: { color: "#fff" },
  messageTime: { fontSize: 10, color: "#999", marginTop: 4 },
  myMessageTime: { color: "rgba(255,255,255,0.7)" },
  messageFooter: { flexDirection: "row", alignItems: "center" },
  messageStatus: { fontSize: 10, marginLeft: 4 },
  inputContainer: { flexDirection: "row", padding: 12, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#eee", alignItems: "flex-end" },
  addButton: { padding: 8, marginRight: 8 },
  input: { flex: 1, backgroundColor: "#f5f5f5", padding: 12, paddingHorizontal: 16, borderRadius: 24, fontSize: 14, marginRight: 8, maxHeight: 100, color: "#333" },
  sendButton: { backgroundColor: "#E11D48", width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center" },
  sendButtonDisabled: { opacity: 0.6 },
  micButton: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", backgroundColor: "#f5f5f5" },
  menuOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  addMenu: { backgroundColor: "#fff", borderRadius: 16, padding: 16, width: "80%" },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 12 },
  menuIconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center", marginRight: 12 },
  menuText: { fontSize: 16, color: "#333" },
  mediaImage: { width: 200, height: 150, borderRadius: 8, marginBottom: 8 },
  blurImage: { opacity: 0.6 },
  downloadButton: { position: "absolute", top: "50%", left: "50%", marginTop: -20, marginLeft: -20, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  downloadButtonSmall: { position: "absolute", bottom: 8, right: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  videoContainer: { alignItems: "center", padding: 16 },
  videoThumbnail: { width: 200, height: 150, borderRadius: 8 },
  videoPreviewContainer: { position: "relative" },
  playButtonOverlay: { position: "absolute", top: "50%", left: "50%", marginTop: -25, marginLeft: -25, width: 50, height: 50, borderRadius: 25, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  videoPlaceholder: { alignItems: "center", padding: 16 },
  videoText: { fontSize: 12, color: "#666", marginTop: 4 },
  documentContainer: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  myDocumentContainer: { backgroundColor: "rgba(225,29,72,0.15)", borderWidth: 1, borderColor: "rgba(225,29,72,0.3)" },
  otherDocumentContainer: { backgroundColor: "#f5f5f5" },
  documentIcon: { width: 40, height: 40, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  pdfIcon: { backgroundColor: "#ef4444" },
  wordIcon: { backgroundColor: "#3b82f6" },
  documentInfo: { flex: 1 },
  documentName: { fontSize: 13, fontWeight: "500", color: "#333" },
  documentType: { fontSize: 11, color: "#666", marginTop: 2 },
  myDocumentType: { color: "rgba(255,255,255,0.7)" },
  voiceContainer: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  playButton: { width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(225,29,72,0.2)", justifyContent: "center", alignItems: "center" },
  playButtonActive: { backgroundColor: "rgba(225,29,72,0.4)" },
  voiceWaveform: { flexDirection: "row", alignItems: "center", gap: 2, marginHorizontal: 8 },
  waveformBar: { width: 3, height: 16, backgroundColor: "rgba(225,29,72,0.3)", borderRadius: 2 },
  waveformBarActive: { backgroundColor: "#E11D48" },
  voiceDuration: { fontSize: 12, color: "#666" },
  contactContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  recordingOverlay: { position: "absolute", bottom: 80, left: 16, right: 16, zIndex: 100 },
  recordingContainer: { backgroundColor: "#333", borderRadius: 16, padding: 16 },
  recordingInfo: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  recordingDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#ef4444", marginRight: 8 },
  recordingText: { color: "#fff", fontSize: 14 },
  recordingSlideHint: { alignItems: "center", marginTop: 8 },
  slideHintText: { color: "#999", fontSize: 12 },
  recordingSlideZone: { marginTop: 12, padding: 16, backgroundColor: "#444", borderRadius: 12 },
  slideZoneInner: { alignItems: "center" },
  releaseText: { color: "#fff", fontSize: 14 },
  callContainer: { flex: 1, backgroundColor: "#1a1a1a", justifyContent: "center", alignItems: "center" },
  callHeader: { alignItems: "center", marginBottom: 50 },
  callName: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  callDuration: { color: "#999", fontSize: 16, marginTop: 8 },
  callActions: { flexDirection: "row", gap: 30 },
  callButton: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#333", justifyContent: "center", alignItems: "center" },
  endCallButton: { backgroundColor: "#ef4444" },
  callingContainer: { flex: 1, backgroundColor: "#1a1a1a", justifyContent: "center", alignItems: "center" },
  callingText: { color: "#fff", fontSize: 18, marginTop: 20 },
  callingName: { color: "#999", fontSize: 14, marginTop: 8 },
  incomingCallContainer: { flex: 1, backgroundColor: "#1a1a1a", justifyContent: "center", alignItems: "center" },
  incomingName: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  incomingType: { color: "#999", fontSize: 16, marginTop: 8 },
  incomingActions: { flexDirection: "row", gap: 50, marginTop: 50 },
  declineButton: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#ef4444", justifyContent: "center", alignItems: "center" },
  acceptButton: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#22c55e", justifyContent: "center", alignItems: "center" },
  viewMediaModal: { flex: 1, backgroundColor: "rgba(0,0,0,0.95)", justifyContent: "center", alignItems: "center" },
  closeModalButton: { position: "absolute", top: 50, right: 20, zIndex: 10, padding: 8 },
  fullImage: { width: Dimensions.get("window").width, height: "80%" },
  fullVideo: { width: Dimensions.get("window").width, height: "80%" },
  videoPlayerContainer: { width: Dimensions.get("window").width, height: "80%", justifyContent: "center", alignItems: "center" },
  videoPlayButton: { width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(225,29,72,0.8)", justifyContent: "center", alignItems: "center" },
  videoPlayOverlayButton: { position: "absolute", top: "50%", left: "50%", marginTop: -30, marginLeft: -30, width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(225,29,72,0.8)", justifyContent: "center", alignItems: "center" },
  videoPlayHint: { color: "#999", fontSize: 14, marginTop: 12 },
  documentViewer: { flex: 1, width: Dimensions.get("window").width, backgroundColor: "#1a1a1a" },
  documentViewerCentered: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  documentIconLarge: { width: 100, height: 100, borderRadius: 16, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center", marginBottom: 20 },
  documentNamePreview: { color: "#fff", fontSize: 18, fontWeight: "600", marginBottom: 8, textAlign: "center" },
  documentViewerText: { color: "#999", fontSize: 14, marginBottom: 24, textAlign: "center" },
  openDocumentButton: { backgroundColor: "#E11D48", paddingHorizontal: 32, paddingVertical: 16, borderRadius: 12, alignItems: "center" },
  openDocumentText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});