import { AccountModel } from "@/models/Account.model";
import { useState } from "react";
import { toast } from "sonner";

export function useVerifiedAccounts() {
    const [selectedAccount, setSelectedAccount] = useState<AccountModel>();

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [filterModal, setFilterModal] = useState(false);

    const handleConfirmDeleteAccount = () => {
        toast("Compte est supprimé")
    }

    return {
      selectedAccount,
      showDeleteModal,
      setShowDeleteModal,
      setSelectedAccount,
      handleConfirmDeleteAccount,
      showDetailsModal,
      setShowDetailsModal,
      filterModal,
      setFilterModal,
    };

}