import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Goes to the #section in the link, or to the top of a new page. */
const ScrollToPlace = () => {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, key]);
  return null;
};

export default ScrollToPlace;
