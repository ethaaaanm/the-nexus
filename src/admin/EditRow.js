import React, { useEffect, useRef, useState } from "react";

/** Which row is open. Asks first if the open one has changes that aren't saved. */
export const useOpenRow = (canLeave) => {
  const [openId, setOpenId] = useState(null);
  return {
    openId,
    toggle: (id) => { if (canLeave()) setOpenId(openId === id ? null : id); },
    close: () => setOpenId(null),
  };
};

/** A line in a list that opens, in place, to be edited. */
const EditRow = ({ open, onToggle, summary, children }) => {
  const row = useRef(null);
  // Closing a longer row above can push this one off the screen.
  useEffect(() => { if (open) row.current.scrollIntoView?.({ block: "nearest" }); }, [open]);
  return (
    <div className={`edit-row ${open ? "open" : ""}`} ref={row}>
      <button type="button" className="edit-row-top" aria-expanded={open} onClick={onToggle}>
        {summary}
        <span className="chevron" aria-hidden="true" />
      </button>
      {open && <div className="edit-row-body">{children}</div>}
    </div>
  );
};

export default EditRow;
