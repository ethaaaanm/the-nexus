import React, { useEffect, useState } from "react";
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebaseConfig";
import "../home/home.css";
import "./admin.css";
import { MdDeleteForever } from "react-icons/md";
import { FaEdit } from "react-icons/fa";
import { hasNoTeams, sideTeams, sortGames, sportName, winner } from "../league/league";
import { sportIcons } from "../league/sportIcons";
import { useSeasons } from "../league/useSeasons";
import { logOut } from "../auth/scorekeeper";
import GameForm from "./GameForm";
import SeasonSection from "./SeasonSection";

const AdminPage = () => {
  const [teams, setTeams] = useState([]);
  const { seasons, season } = useSeasons();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const teamsSnapshot = await getDocs(collection(db, "teams"));
        const teamsList = teamsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        setTeams(teamsList);
      } catch (error) {
        console.error("Error fetching teams:", error);
      }
    };

    fetchTeams();
  }, []);

  /**** Start of Announcement Functions  ****/
  const [announcements, setAnnouncements] = useState([]);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: "", content: "" });
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      const announcementsCollection = collection(db, "announcements");
      const snapshot = await getDocs(announcementsCollection);

      const fetchedAnnouncements = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

      fetchedAnnouncements.sort((a, b) => new Date(b.date) - new Date(a.date));

      setAnnouncements(fetchedAnnouncements);
    };

    fetchAnnouncements();
  }, []);

  const handleAddAnnouncement = async () => {
    const isConfirmed = window.confirm("Are you sure you want to add this announcement?");
    if (!isConfirmed) return;

    if (!newAnnouncement.content.trim()) return;

    try {
      const announcementsCollection = collection(db, "announcements");
      const currentDate = new Date();
      const formattedDate = `${currentDate.getMonth() + 1}/${currentDate.getDate()}/${currentDate.getFullYear()}`;

      const newAnnouncementWithDate = {
        ...newAnnouncement,
        date: formattedDate,
      };
      await addDoc(announcementsCollection, newAnnouncementWithDate);
      setNewAnnouncement({ title: "", content: "" });
      alert("Announcement added successfully!");
      window.location.reload();
    } catch (error) {
      console.error("Error adding announcement:", error);
      alert("The announcement wasn't added. Try again.");
    }
  };

  const handleUpdateAnnouncement = async () => {
    if (!editing) return;

    const isConfirmed = window.confirm("Are you sure you want to update this announcement?");
    if (!isConfirmed) return;

    try {
      const announcementRef = doc(db, "announcements", editing.id);
      const updatedAnnouncement = {
        ...editing,
        date: new Date().toISOString().split("T")[0],
      };

      await updateDoc(announcementRef, updatedAnnouncement);
      setEditing(null);
      alert("Announcement updated successfully!");
      window.location.reload();
    } catch (error) {
      console.error("Error updating announcement:", error);
      alert("Error updating announcement");
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    const isConfirmed = window.confirm("Are you sure you want to delete this announcement?");
    if (!isConfirmed) return;

    try {
      const announcementRef = doc(db, "announcements", id);
      await deleteDoc(announcementRef);
      alert("Announcement deleted successfully!");
      window.location.reload();
    } catch (error) {
      console.error("Error deleting announcement:", error);
      alert("Error deleting announcement");
    }
  };
  /**** End of Announcement Functions ****/

  /**** Start of Schedule Functions ****/
  const [schedule, setSchedule] = useState([]);
  const [editingSchedule, setEditingSchedule] = useState(null);

  useEffect(() => {
    fetchSchedule();
  }, []);

  const fetchSchedule = async () => {
    try {
      const scheduleSnapshot = await getDocs(collection(db, "schedule"));
      setSchedule(sortGames(scheduleSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))));
    } catch (error) {
      console.error("Error fetching schedule:", error);
    }
  };

  const saveGame = async (game) => {
    const { id, ...fields } = game;
    if (!window.confirm(`Are you sure you want to ${id ? "update" : "add"} this game?`)) return false;
    try {
      if (id) await updateDoc(doc(db, "schedule", id), fields);
      else await addDoc(collection(db, "schedule"), fields);
    } catch (error) {
      console.error("Error saving game:", error);
      alert("The game wasn't saved. Try again.");
      return false;
    }
    setEditingSchedule(null);
    alert("Game saved.");
    fetchSchedule();
    return true;
  };

  const handleDeleteSchedule = async (id) => {
    const isConfirmed = window.confirm("Are you sure you want to delete this game?");
    if (!isConfirmed) return;

    try {
      await deleteDoc(doc(db, "schedule", id));
    } catch (error) {
      console.error("Error deleting game:", error);
      alert("The game wasn't deleted. Try again.");
      return;
    }
    setSchedule(schedule.filter((item) => item.id !== id));
  };
  /**** End of Schedule Functions ****/

  /**** Start of Team Functions ****/
  const [editingTeam, setEditingTeam] = useState(null);

  const startEditingTeam = (team) => {
    setEditingTeam({ ...team });
  };

  const handleUpdateTeam = async () => {
    if (!editingTeam) return;

    try {
      const teamRef = doc(db, "teams", editingTeam.id);
      await updateDoc(teamRef, {
        name: editingTeam.name,
        abbrev: editingTeam.abbrev,
      });

      setTeams(teams.map((team) => (team.id === editingTeam.id ? editingTeam : team)));
      alert("Team updated successfully!");
      setEditingTeam(null);
    } catch (error) {
      console.error("Error updating team:", error);
      alert("Failed to update team.");
    }
  };
  /**** End of Team Functions ****/

  return (
    <div className="admin-container">
      <div className="admin">
        <h1 className="admin-title">Admin Panel</h1>
        <button className="user-auth-login-button" onClick={logOut}>Log Out</button>
        <div className="team-section">
          {/* Team Display Section */}
          <div className="team-display">
            <h2 className="edit-team-title">Team Details</h2>
            {teams.map((team) => (
              <div className="team-item" key={team.id}>
                <h3>{team.name}</h3>
                <div className="edit-team-row">
                  <h4>Abbrev: {team.abbrev}</h4>
                </div>
                <button
                  className="admin-edit-button"
                  onClick={() => startEditingTeam(team)}
                >
                  <FaEdit />
                </button>
              </div>
            ))}
          </div>

          {/* Edit Team Form - Now outside of team-display but inside team-section */}
          {editingTeam && (
            <div className="edit-team-form">
              <h2>Edit Team</h2>
              <div className="edit-team-form-column">
                <label>Team Name:</label>
                <input
                  type="text"
                  value={editingTeam.name}
                  onChange={(e) => setEditingTeam({ ...editingTeam, name: e.target.value })}
                />

                <label>Abbreviation:</label>
                <input
                  type="text"
                  value={editingTeam.abbrev}
                  onChange={(e) => setEditingTeam({ ...editingTeam, abbrev: e.target.value })}
                />
              </div>

              <button onClick={handleUpdateTeam}>Update Team</button>
              <button onClick={() => setEditingTeam(null)}>Cancel</button>
            </div>
          )}
        </div>

        {season && <SeasonSection seasons={seasons} season={season} teams={teams} />}

        {/* Left: Display Announcements */}
        <div className="announcements-section">
          <div className="announcements-list">
            <h2 className="current-announcements">Current Announcements</h2>
            {[...announcements].map((announcement, index) => (
              <div className={`announcement-item ${announcement.content.includes("The Nexus") ? "last-item" : ""}`} key={index}>
                {announcement.title && <h3>{announcement.title}</h3>}
                {announcement.date && <p className="admin-news-date">{announcement.date}</p>}
                <p>{announcement.content}</p>

                {/* Actions for non-final announcements */}
                <div className="admin-actions">
                  <button title="Edit Announcement" className="admin-edit-button" onClick={() => setEditing(announcement)}>
                    <FaEdit />
                  </button>
                  <button title="Delete Announcement" className="admin-delete-button" onClick={() => handleDeleteAnnouncement(announcement.id)}>
                    <MdDeleteForever />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Add or Edit Announcement Form */}
          <div className="announcement-update-container">
            <h2 className="announcement-update-title">{editing ? "Edit Announcement" : "Add Announcement"}</h2>
            <input
              type="text"
              placeholder="Title"
              value={editing ? editing.title : newAnnouncement.title}
              onChange={(e) =>
                editing
                  ? setEditing({ ...editing, title: e.target.value })
                  : setNewAnnouncement({ ...newAnnouncement, title: e.target.value })
              }
            />
            <textarea
              placeholder="Description"
              value={editing ? editing.content : newAnnouncement.content}
              onChange={(e) =>
                editing
                  ? setEditing({ ...editing, content: e.target.value })
                  : setNewAnnouncement({ ...newAnnouncement, content: e.target.value })
              }
            ></textarea>
            <button onClick={editing ? handleUpdateAnnouncement : handleAddAnnouncement}>
              {editing ? "Update Announcement" : "Add Announcement"}
            </button>
            {editing && <button onClick={() => setEditing(null)}>Cancel</button>}
          </div>
        </div>

        {/* Schedule Section */}
        <div className="admin-schedule-section">
          <div className="admin-schedule-list">
            <h2 className="admin-current-schedule">Current Schedule</h2>
            {schedule.map((item) => (
              <div key={item.id} className="admin-schedule-item">
                <div className="row-top">
                  <div className="sport-title-wrapper">
                    <img src={sportIcons[item.sport]} alt={`${item.sport} icon`} className="sport-icon" />
                    <h3 className="sport-title">{sportName(item)}</h3>
                  </div>
                  <p className="admin-schedule-date">{item.year} | {item.date}</p>
                </div>
                {item.video && (
                  <p><a href={item.video} target="_blank" rel="noopener noreferrer">Watch Video</a></p>
                )}
                <ul>
                  {[item.team1, item.team2].map((team, index) =>
                    team ? (
                      <li key={index}>
                        Team: {hasNoTeams(item) ? "Mixed" : sideTeams(team).map((id) => teams.find((t) => t.id === id)?.name ?? "Unknown").join(" + ")}
                        {winner(item) === index && " (won)"} <br />
                        Scores: {team.scores?.length ? team.scores.join(" | ") : "No scores yet"}
                        <br /><br />
                      </li>
                    ) : null
                  )}
                </ul>
                <div className="admin-actions">
                  <button title="Edit Schedule" className="admin-edit-button" onClick={() => setEditingSchedule(item)}>
                    <FaEdit />
                  </button>
                  <button title="Delete Schedule" className="admin-delete-button" onClick={() => handleDeleteSchedule(item.id)}>
                    <MdDeleteForever />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Add or Edit Schedule Form */}
          {season && (
            <GameForm
              key={editingSchedule?.id ?? `new-${schedule.length}`}
              game={editingSchedule}
              teams={teams}
              seasons={seasons}
              season={season}
              onSave={saveGame}
              onCancel={() => setEditingSchedule(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPage;