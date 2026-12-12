import { useEffect } from 'react';
import { pageTitle } from '../utils/format.js';

// Sets the browser tab title to "<title> | Incident Tracker".
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = pageTitle(title);
  }, [title]);
}
