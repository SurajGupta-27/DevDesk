import { useEffect, useState } from "react";

// Like useState(""), but the message clears itself after `ms`.
// Used for "Project created successfully!" style messages.
export function useTimedMessage(ms = 3000) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => setMessage(""), ms);

    // If the message changes or the page unmounts first, cancel the timer.
    return () => clearTimeout(timer);
  }, [message, ms]);

  return [message, setMessage];
}
