import React, { useState } from "react";

// A date alone is read as UTC, which can show the day before. Add a time to keep it local.
export const newsDate = (date = "") => new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00` : date);

const SHORT = 220;

const NewsItem = ({ title, date, content = "" }) => {
  const [open, setOpen] = useState(false);
  const text = content.replace(/\\n/g, "\n").trim();
  const isLong = text.length > SHORT;
  const shown = open || !isLong ? text : `${text.slice(0, SHORT).replace(/\s+\S*$/, "")}…`;
  const day = newsDate(date);

  return (
    <article>
      <h3>{title}</h3>
      {!Number.isNaN(day.getTime()) && (
        <p className="news-when">{day.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
      )}
      <p className="news-body">{shown}</p>
      {isLong && (
        <button className="text-button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : "Read more"}</button>
      )}
    </article>
  );
};

const News = ({ items }) => {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? items : items.slice(0, 3);
  return (
    <section id="news">
      <div className="section-top">
        <h2 className="heading">News</h2>
        {items.length > 3 && (
          <button className="text-button" onClick={() => setShowAll(!showAll)}>{showAll ? "Latest news" : "All news"}</button>
        )}
      </div>
      <div className="news-list">
        {shown.map((item) => <NewsItem key={item.id} {...item} />)}
        {items.length === 0 && <p className="empty">No news yet.</p>}
      </div>
    </section>
  );
};

export default News;
