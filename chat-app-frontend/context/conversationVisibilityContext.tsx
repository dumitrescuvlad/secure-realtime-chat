import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ARCHIVED_KEY = "archived_conversations";
const DELETED_KEY = "deleted_conversations";

type ConversationVisibilityContextType = {
  archivedIds: string[];
  deletedIds: string[];
  archiveConversation: (id: string) => void;
  unarchiveConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
};

const ConversationVisibilityContext = createContext<
  ConversationVisibilityContextType | undefined
>(undefined);

export const ConversationVisibilityProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [archivedIds, setArchivedIds] = useState<string[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const archivedRaw = await AsyncStorage.getItem(ARCHIVED_KEY);
        const deletedRaw = await AsyncStorage.getItem(DELETED_KEY);

        if (archivedRaw) {
          setArchivedIds(JSON.parse(archivedRaw));
        }
        if (deletedRaw) {
          setDeletedIds(JSON.parse(deletedRaw));
        }
      } catch (error) {
        console.log("Error loading conversation visibility data: ", error);
      }
    };

    load();
  }, []);

  const persistArchived = async (ids: string[]) => {
    setArchivedIds(ids);
    try {
      await AsyncStorage.setItem(ARCHIVED_KEY, JSON.stringify(ids));
    } catch (error) {
      console.log("Error saving archived conversations: ", error);
    }
  };

  const persistDeleted = async (ids: string[]) => {
    setDeletedIds(ids);
    try {
      await AsyncStorage.setItem(DELETED_KEY, JSON.stringify(ids));
    } catch (error) {
      console.log("Error saving deleted conversations: ", error);
    }
  };

  const archiveConversation = (id: string) => {
    if (!archivedIds.includes(id)) {
      persistArchived([...archivedIds, id]);
    }
  };

  const unarchiveConversation = (id: string) => {
    persistArchived(archivedIds.filter((x) => x !== id));
  };

  const deleteConversation = (id: string) => {
    // Permanent delete on this client
    const updatedDeleted = archivedIds.includes(id)
      ? [...deletedIds, id]
      : [...deletedIds, id];

    const uniqueDeleted = Array.from(new Set(updatedDeleted));

    persistDeleted(uniqueDeleted);
    persistArchived(archivedIds.filter((x) => x !== id));
  };

  return (
    <ConversationVisibilityContext.Provider
      value={{
        archivedIds,
        deletedIds,
        archiveConversation,
        unarchiveConversation,
        deleteConversation,
      }}
    >
      {children}
    </ConversationVisibilityContext.Provider>
  );
};

export const useConversationVisibility = () => {
  const ctx = useContext(ConversationVisibilityContext);
  if (!ctx) {
    throw new Error(
      "useConversationVisibility must be used inside ConversationVisibilityProvider"
    );
  }
  return ctx;
};
