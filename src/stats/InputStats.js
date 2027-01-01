import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { collection, doc, getDocs, setDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";
import SeasonPicker from "../league/SeasonPicker";
import { useSeasons } from "../league/useSeasons";
import { STAT_FIELDS, gamesInSeason, monthsWithGames, parseStat, playerTeam, seasonAverages, sportName } from "../league/league";
import { sportIcons } from "../league/sportIcons";
import { logOut } from "../auth/scorekeeper";
import { BiSolidPencil, BiCheck } from "react-icons/bi";
import { FaPlus } from "react-icons/fa";
import DateDropdown from "../home/DateDropdown";
import TeamSelector from "./TeamSelector";
import PlayerDropdown from "./PlayerDropdown";
import "./inputstats.css";


/*** COMPANION COMPONENT ***/
const PillButton = ({ label, value, onSave }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [inputValue, setInputValue] = useState(value ?? "");

    const handleSave = () => {
        setIsEditing(false);
        onSave(inputValue);
    };

    return isEditing ? (
        <div className="pill-button-edit">
            <input
                type="text"
                className="input-player-stat-input"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                autoFocus
            />
            <button className="save-icon-button" onClick={handleSave}>
                <BiCheck className="save-icon" />
            </button>
        </div>
    ) : (
        <button className="input-player-stat-button" onClick={() => setIsEditing(true)}>
            <h4 className="input-player-stat-value">
                {label}: {inputValue || "-"}
            </h4>
            <BiSolidPencil className="input-player-edit-icon" />
        </button>
    );
};

const InputStats = () => {
    const [players, setPlayers] = useState([]);
    const [allTeams, setTeams] = useState([]);
    const [schedules, setSchedules] = useState([]);
    const [selectedPlayer, setSelectedPlayer] = useState(null);
    const { seasons, season, pickSeason } = useSeasons();
    const selectedYear = season?.year;
    const teams = allTeams.filter(team => season?.teamIds?.includes(team.id));
    const wholeSeason = `${selectedYear} Season`;
    const [pickedMonth, setSelectedMonth] = useState(null);
    const selectedMonth = pickedMonth ?? wholeSeason;
    const [selectedTeam, setSelectedTeam] = useState("ALL");
    const [stats, setStats] = useState({});
    const [newPlayer, setNewPlayer] = useState(null);
    const [isEditingName, setIsEditingName] = useState(false);
    const [editedName, setEditedName] = useState("");
    const [editingStat, setEditingStat] = useState(null);
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        fetchPlayers();
        fetchSchedules();
        fetchTeams();
    }, []);

    const fetchPlayers = async () => {
        const querySnapshot = await getDocs(collection(db, "players"));
        const playerList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPlayers(playerList);
    };

    const fetchSchedules = async () => {
        try {
            const querySnapshot = await getDocs(collection(db, "schedule"));
            setSchedules(querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
        } catch (error) {
            console.error("Error fetching schedule:", error);
        }
    };

    const fetchTeams = async () => {
        const querySnapshot = await getDocs(collection(db, "teams"));
        const teamList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTeams(teamList);
    };

    const handleTeamChange = (teamID) => {
        setSelectedTeam(teamID === "select" ? "ALL" : teamID);

        if (newPlayer) {
            setNewPlayer(prev => ({ ...prev, teamID: teamID }));
        }
    };

    const handleStatChange = (scheduleID, stat, value) => {
        setStats((prevStats) => ({
            ...prevStats,
            [scheduleID]: { ...prevStats[scheduleID], [stat]: parseStat(value) },
        }));
    };

    const submitStats = async () => {
        if (!selectedPlayer) return alert("Please select a player.");
        if (!Object.keys(stats).length) return alert("No stats to submit."); // may not be needed

        const playerRef = doc(db, "players", selectedPlayer.id);
        const updatedStats = { ...selectedPlayer.Stats };

        Object.entries(stats).forEach(([scheduleID, statData]) => {
            const schedule = schedules.find(s => s.id === scheduleID);
            if (schedule) {
                updatedStats[scheduleID] = { sport: schedule.sport, ...statData };
            }
        });

        try {
            await updateDoc(playerRef, { Stats: updatedStats, seasonAverages: seasonAverages(updatedStats, schedules) });
        } catch (error) {
            console.error("Error saving stats:", error);
            return alert("The stats weren't saved. Try again.");
        }
        setSelectedPlayer({ ...selectedPlayer, Stats: updatedStats });
        alert("Stats updated successfully!");
        fetchPlayers();
    };

    const handlePlayerSelect = async (player) => {
        setSelectedPlayer(player);

        const updatedStats = {};

        schedules.forEach(schedule => {
            updatedStats[schedule.id] = player.Stats?.[schedule.id] || {};
        });

        setStats(updatedStats);
        setNewPlayer(null);
        setIsEditingName(false);
        setEditingStat(null);
    };

    const changeSeason = (year) => {
        setNewPlayer(null);
        setSelectedMonth(null);
        setSelectedTeam("ALL");
        pickSeason(year);
    };

    const changePlayerTeam = async (teamID) => {
        // Older players have one team, which was their 2025 team.
        const playerTeams = { ...(selectedPlayer.teams ?? { 2025: selectedPlayer.teamID }), [selectedYear]: teamID };
        try {
            await updateDoc(doc(db, "players", selectedPlayer.id), { teams: playerTeams });
        } catch (error) {
            console.error("Error changing team:", error);
            return alert("The team wasn't changed. Try again.");
        }
        const updated = { ...selectedPlayer, teams: playerTeams };
        setSelectedPlayer(updated);
        setPlayers(players.map(player => (player.id === updated.id ? updated : player)));
    };

    const startNewPlayer = () => {
        setNewPlayer({
            playerID: `player_${Date.now()}`,
            playerName: "",
            teamID: selectedTeam === "ALL" ? "" : selectedTeam,
            Age: "",
            Height: "",
        });
        setSelectedPlayer(null);
    };

    const saveNewPlayer = async () => {
        if (!newPlayer.playerName || !newPlayer.teamID) {
            return alert("Add a name and a team before saving.");
        }

        const playerRef = doc(db, "players", newPlayer.playerID);
        try {
            await setDoc(playerRef, { ...newPlayer, teams: { [selectedYear]: newPlayer.teamID } });
        } catch (error) {
            console.error("Error creating player:", error);
            return alert("The player wasn't saved. Try again.");
        }

        alert("Player created successfully!");

        setPlayers([...players, newPlayer]);
        setSelectedPlayer(newPlayer);
        setNewPlayer(null);

        window.location.reload();
    };

    const handleNameEdit = () => {
        setIsEditingName(true);
        setEditedName(selectedPlayer.playerName);
    };

    const saveNameEdit = async () => {
        if (!editedName.trim()) return; // Prevent saving empty names
        const playerRef = doc(db, "players", selectedPlayer.id);
        await updateDoc(playerRef, { playerName: editedName });
        setSelectedPlayer({ ...selectedPlayer, playerName: editedName });
        setIsEditingName(false);
    };

    const handleStatClick = (scheduleID, stat) => {
        setEditingStat({ scheduleID, stat });
    };

    const deletePlayer = async () => {
        if (!selectedPlayer) return alert("No player selected.");

        const confirmDelete = window.confirm(`Are you sure you want to delete ${selectedPlayer.playerName}? There's no going back!`);
        if (!confirmDelete) return;

        try {
            // Delete from Firestore
            await deleteDoc(doc(db, "players", selectedPlayer.id));

            // Update local state
            setPlayers(players.filter(p => p.id !== selectedPlayer.id));
            setSelectedPlayer(null);
            alert("Player deleted successfully. Laytah!");
        } catch (error) {
            console.error("Error deleting player:", error);
            alert("There was an error deleting the player.");
        }
    };

    const seasonGames = gamesInSeason(schedules, selectedYear);
    const filteredSchedules = selectedMonth === wholeSeason
        ? seasonGames
        : seasonGames.filter(schedule => schedule.month.toLowerCase() === selectedMonth.toLowerCase());


    /*** MAIN COMPONENT ***/
    return (
        <div className="input-stats-container">
            <div className="input-stats">
                <div className="input-stats-title-mobile">
                    Input Stats
                </div>
                <div className="input-stats-sidebar">
                    <Link to="/stats" className="exit-button-link">
                        <button className="exit-button"> Exit </button>
                    </Link>

                    <SeasonPicker seasons={seasons} season={season} onPick={changeSeason} />

                    <div className="player-dropdown-mobile">
                        <PlayerDropdown
                            players={players.filter(player => !selectedTeam || selectedTeam === "ALL" || playerTeam(player, selectedYear) === selectedTeam)}
                            onPlayerSelect={handlePlayerSelect}
                            defaultPlayer={selectedPlayer}
                            teams={teams}
                            year={selectedYear}
                        />
                    </div>

                    <div className="input-stats-column">
                        <TeamSelector key={selectedYear} teams={teams} defaultTeamId="GEN1" onTeamChange={handleTeamChange} />
                        <ul className="input-player-list">
                            {players
                                .filter(player => !selectedTeam || selectedTeam === "ALL" || playerTeam(player, selectedYear) === selectedTeam)
                                .map((player) => (
                                    <li
                                        className={`input-player-item ${selectedPlayer?.id === player.id ? "active" : ""}`}
                                        key={player.id}
                                        onClick={() => handlePlayerSelect(player)}
                                    >
                                        <h4 className={`input-player-sidebar-name ${selectedPlayer?.id === player.id ? "active" : ""}`}>{player.playerName}</h4>
                                        <h5 className={`input-player-sidebar-team ${selectedPlayer?.id === player.id ? "active" : ""}`}>
                                            {teams.find(t => t.id === playerTeam(player, selectedYear))?.abbrev || "No team"}
                                        </h5>
                                    </li>
                                ))}
                        </ul>

                        <button className="input-add-player-button" onClick={startNewPlayer}>
                            <FaPlus className="input-add-icon" /> Add Player
                        </button>
                    </div>
                </div>

                <div className="input-stats-content">
                    {selectedPlayer ? (
                        <>
                            <div className="input-player-header">
                                <div className="input-player-info-column ">
                                    <label className="input-player-team">
                                        {selectedYear} team{" "}
                                        <select value={playerTeam(selectedPlayer, selectedYear) ?? ""} onChange={(e) => changePlayerTeam(e.target.value)}>
                                            <option value="">No team</option>
                                            {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                                        </select>
                                    </label>
                                    <h1 className="input-player-name">
                                        {isEditingName ? (
                                            <div className="edit-player-name-row">
                                                <input
                                                    type="text"
                                                    className="input-edit-player-name"
                                                    value={editedName}
                                                    onChange={(e) => setEditedName(e.target.value)}
                                                    autoFocus
                                                    onKeyDown={(e) => e.key === "Enter" && saveNameEdit()}
                                                />
                                                <button className="save-icon-button" onClick={saveNameEdit}>
                                                    <BiCheck className="save-icon" />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="edit-player-name-button" onClick={handleNameEdit}>
                                                {selectedPlayer.playerName}
                                                <BiSolidPencil className="edit-player-name-icon" />
                                            </div>
                                        )}
                                    </h1>

                                    <div className="input-player-stat-button-row">
                                        <PillButton
                                            key={`age-${selectedPlayer.id}`}
                                            label="Age"
                                            value={selectedPlayer?.Age}
                                            onSave={(newValue) => {
                                                const updatedPlayer = { ...selectedPlayer, Age: newValue };
                                                setSelectedPlayer(updatedPlayer);
                                                updateDoc(doc(db, "players", selectedPlayer.id), { Age: newValue });
                                            }}
                                        />
                                        <PillButton
                                            key={`height-${selectedPlayer.id}`}
                                            label="Height"
                                            value={selectedPlayer?.Height}
                                            onSave={(newValue) => {
                                                const updatedPlayer = { ...selectedPlayer, Height: newValue };
                                                setSelectedPlayer(updatedPlayer);
                                                updateDoc(doc(db, "players", selectedPlayer.id), { Height: newValue });
                                            }}
                                        />
                                    </div>
                                </div>

                                <div className="input-stat-left-column">
                                    <div className="input-stat-date-dropdown">
                                        <DateDropdown
                                            key={selectedYear}
                                    months={[...monthsWithGames(seasonGames), wholeSeason]}
                                            defaultMonth={season ? selectedMonth : "Loading"}
                                            onMonthChange={setSelectedMonth}
                                        />
                                    </div>

                                    <div className="input-stat-left-button-row">
                                        <div className="user-deletion">
                                            <button onClick={deletePlayer} className="user-delete-button"><h4>Delete Player</h4></button>
                                        </div>
                                        <div className="user-authorization">
                                            <button onClick={logOut} className="user-auth-login-button"><h4>Log Out</h4></button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="input-stat-date-dropdown-mobile">
                                <DateDropdown
                                    key={selectedYear}
                                    months={[...monthsWithGames(seasonGames), wholeSeason]}
                                    defaultMonth={season ? selectedMonth : "Loading"}
                                    onMonthChange={setSelectedMonth}
                                />
                            </div>

                            {/* Stats Input Sections */}
                            <div className="input-sport-stat-section">
                                {filteredSchedules.length > 0 ? (
                                    <div className="schedule-stats-list">
                                        {filteredSchedules.map(schedule => (
                                            <div className="input-sport-stat-card" key={schedule.id}>
                                                <div className="input-sport-stat-header">
                                                    <div className="input-sport-stat-header-left">
                                                        <img src={sportIcons[schedule.sport]} alt={`${schedule.sport} icon`} className="input-sport-stat-icon" />
                                                        <div className="input-sport-stat-header-mobile">
                                                            <h3 className="sport-title">{sportName(schedule)}</h3>
                                                            <h4 className="schedule-date-mobile">{schedule.date}</h4>
                                                        </div>
                                                        <h2 className="input-sport-stat-title">{sportName(schedule)}</h2>
                                                    </div>
                                                    <p className="input-sport-stat-date">{schedule.date}</p>
                                                </div>
                                                <div className="input-sport-stat-row">
                                                    {STAT_FIELDS[schedule.sport]?.map(stat => (
                                                        <div key={stat} className="input-sport-stat-box" onClick={() => handleStatClick(schedule.id, stat)}>
                                                            <div className="input-sport-text-column">
                                                                <p className="input-sport-current-stat">{stat}</p>
                                                                <p className="input-sport-edit-indicator logged-in">Edit</p>
                                                            </div>
                                                            {editingStat?.scheduleID === schedule.id && editingStat?.stat === stat ? (
                                                                <input
                                                                    className="input-sport-stat-editor"
                                                                    type="number"
                                                                    min={0}
                                                                    max={100}
                                                                    value={stats[schedule.id]?.[stat] ?? ""}
                                                                    onChange={(e) => handleStatChange(schedule.id, stat, e.target.value)}
                                                                    onBlur={() => setEditingStat(null)}
                                                                    autoFocus
                                                                />
                                                            ) : (
                                                                <p className="input-sport-stat-display">
                                                                    {stats[schedule.id]?.[stat] ?? "-"}
                                                                </p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p>No schedules found for the selected month.</p>
                                )}
                            </div>
                            <button className="save-stats-button" onClick={submitStats}>Save Stats</button>
                        </>
                    ) : newPlayer ? (
                        <div className="new-player-form">
                            <h2 className="new-player-title">Create New Player</h2>
                            <div className="new-player-header">
                                <input
                                    className="new-player-input-name"
                                    type="text"
                                    placeholder="Player Name"
                                    value={newPlayer.playerName}
                                    onChange={(e) => setNewPlayer({ ...newPlayer, playerName: e.target.value })}
                                />
                                <TeamSelector key={selectedYear} teams={teams} defaultTeamId="SELECT TEAM" onTeamChange={handleTeamChange} />
                                <div className="new-player-row">
                                    <PillButton
                                        label="Age"
                                        value={newPlayer.Age}
                                        onSave={(newValue) => setNewPlayer({ ...newPlayer, Age: newValue })}
                                    />
                                    <PillButton
                                        label="Height"
                                        value={newPlayer.Height}
                                        onSave={(newValue) => setNewPlayer({ ...newPlayer, Height: newValue })}
                                    />
                                </div>

                                <button className="save-stats-button" onClick={saveNewPlayer}>Save Player</button>
                            </div>
                        </div>
                    ) : (
                        <p>Select or create a player to start editing.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default InputStats;