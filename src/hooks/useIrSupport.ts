import { useEffect, useState } from "react";

import { detectIrSupport, IrSupport } from "@/services/ir";

const initial: IrSupport = {
  loading: true,
  supported: false,
  reason: "Consultando el emisor infrarrojo…",
  model: "",
  native: false,
  frequencies: [],
};

export function useIrSupport() {
  const [status, setStatus] = useState<IrSupport>(initial);

  useEffect(() => {
    let mounted = true;
    detectIrSupport()
      .then((result) => {
        if (mounted) setStatus(result);
      })
      .catch(() => {
        if (mounted) {
          setStatus({
            ...initial,
            loading: false,
            reason: "No se pudo consultar el emisor infrarrojo.",
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  return status;
}
