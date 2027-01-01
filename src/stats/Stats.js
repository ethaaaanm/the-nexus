import { React, useState, useEffect } from "react";
import { Link, useLocation } from 'react-router-dom';
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";

import TeamDropdown from "./TeamDropdown";
import GameDropdown from "./GameDropdown";
import SeasonPicker from "../league/SeasonPicker";
import { useSeasons } from "../league/useSeasons";
import { GAMES_PLAYED, STAT_FIELDS, gamesInSeason, hasPlayed, playerTeam, rankScore, shortStat, standings } from "../league/league";
import UltimateIcon from "../res/images/ic_ultimate.svg";
import UltimateActive from "../res/images/ic_ultimate_active.svg"
import UltimateHover from "../res/images/ic_ultimate_hover.svg"
import SoftballIcon from "../res/images/ic_softball.svg";
import SoftballActive from "../res/images/ic_softball_active.svg"
import SoftballHover from "../res/images/ic_softball_hover.svg"
import BasketballIcon from "../res/images/ic_basketball.svg";
import BasketballActive from "../res/images/ic_basketball_active.svg"
import BasketballHover from "../res/images/ic_basketball_hover.svg"
import VolleyballIcon from "../res/images/ic_volleyball.svg";
import VolleyballActive from "../res/images/ic_volleyball_active.svg"
import VolleyballHover from "../res/images/ic_volleyball_hover.svg"

import "./stats.css";

const Stats = () => {
    const [selectedSchedule, setSelectedSchedule] = useState({ id: "season", name: "" });
    const { seasons, season, pickSeason } = useSeasons();
    const selectedYear = season?.year;
    const [hoveredSport, setHoveredSport] = useState(null);
    const [players, setPlayers] = useState([]);
    const [allTeams, setTeams] = useState([]);
    const [allGames, setAllGames] = useState([]);
    const [selectedTeam, setSelectedTeam] = useState("ALL");
    const location = useLocation();
    const [selectedSport, setSelectedSport] = useState(() => {
        return location.state?.selectedSport || "Softball";
    });

    const sportsIcon = [
        { id: "Softball", defaultIcon: SoftballIcon, hoverIcon: SoftballHover, activeIcon: SoftballActive, alt: "Softball Button" },
        { id: "Basketball", defaultIcon: BasketballIcon, hoverIcon: BasketballHover, activeIcon: BasketballActive, alt: "Basketball Button" },
        { id: "Ultimate Frisbee", defaultIcon: UltimateIcon, hoverIcon: UltimateHover, activeIcon: UltimateActive, alt: "Ultimate Frisbee Button" },
        { id: "Volleyball", defaultIcon: VolleyballIcon, hoverIcon: VolleyballHover, activeIcon: VolleyballActive, alt: "Volleyball Button" },
    ];

    const getStatFields = (sport, isSeason) =>
        isSeason ? [GAMES_PLAYED, ...STAT_FIELDS[sport]] : STAT_FIELDS[sport];

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const fetchPlayers = async () => {
        try {
            const querySnapshot = await getDocs(collection(db, "players"));
            const playerList = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            }));
            setPlayers(playerList);

        } catch (error) {
            console.error("Error fetching players:", error);
        }
    };

    const fetchSchedules = async () => {
        try {
            const querySnapshot = await getDocs(collection(db, "schedule"));
            const games = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
            setAllGames(games);
        } catch (error) {
            console.error("Error fetching schedule:", error);
        }
    };

    const fetchTeams = async () => {
        const querySnapshot = await getDocs(collection(db, "teams"));
        const teamList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTeams(teamList);
    };

    useEffect(() => {
        fetchPlayers();
        fetchSchedules();
        fetchTeams();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
    }, []);

    const schedules = season ? gamesInSeason(allGames, season.year) : [];
    // This season's teams, best first, with the records worked out from the games.
    const teams = season
        ? standings(schedules, season).flatMap(({ id, record }) => {
            const team = allTeams.find(t => t.id === id);
            return team ? [{ ...team, record }] : [];
        })
        : [];

    const changeSeason = (year) => {
        setSelectedTeam("ALL");
        setSelectedSchedule({ id: "season", name: `${year} Season` });
        pickSeason(year);
    };

    const handleTeamChange = (teamID) => {
        setSelectedTeam(teamID === "select" ? "ALL" : teamID);
    };

    const handleGameChange = (game) => {
        setSelectedSchedule(game);

        if (game.sport) {
            setSelectedSport(game.sport);
        }

    };

    useEffect(() => {
        setSelectedSchedule((prev) => {
            if (prev.id === "season" || !prev.id) {
                return { id: "season", name: `${selectedYear} Season` };
            }
            return prev;
        });
    }, [selectedYear, selectedSport]);


    const getLeagueLeaders = (players, sport) => {
        const leaders = {};

        getStatFields(selectedSport, selectedSchedule.id === "season")
            .forEach(stat => {
                const topPlayer = players
                    .filter(player => {
                        const matchesTeam = !selectedTeam || selectedTeam === "ALL" || playerTeam(player, selectedYear) === selectedTeam;
                        const stats = selectedSchedule?.id === "season"
                            ? player.seasonAverages?.[selectedYear]?.[sport]
                            : player.Stats?.[selectedSchedule?.id];

                        return matchesTeam && stats && stats[stat] != null;
                    })
                    .reduce((best, player) => {
                        const playerStatValue = Number(
                            selectedSchedule?.id === "season"
                                ? player.seasonAverages?.[selectedYear]?.[sport]?.[stat]
                                : player.Stats?.[selectedSchedule?.id]?.[stat]
                        ) || 0;

                        const bestStatValue = best
                            ? Number(
                                selectedSchedule?.id === "season"
                                    ? best.seasonAverages?.[selectedYear]?.[sport]?.[stat]
                                    : best.Stats?.[selectedSchedule?.id]?.[stat]
                            ) || 0
                            : -Infinity;

                        return playerStatValue > bestStatValue ? player : best;
                    }, null);

                if (topPlayer) {
                    leaders[stat] = {
                        name: topPlayer.playerName,
                        value: selectedSchedule?.id === "season"
                            ? topPlayer.seasonAverages[selectedYear][sport][stat]
                            : topPlayer.Stats[selectedSchedule?.id][stat]
                    };
                }
            });

        return leaders;
    };

    const getPlayerStats = (player) => {
        if (!selectedSchedule) return {};

        const stats = selectedSchedule.id === "season"
            ? player.seasonAverages?.[selectedYear]?.[selectedSport]
            : player.Stats?.[selectedSchedule.id];

        return stats || {};
    };

    const displayedStats = players
        .filter(player => selectedTeam === "ALL" || playerTeam(player, selectedYear) === selectedTeam)
        .filter(player => selectedSchedule.id === "season"
            ? Object.keys(getPlayerStats(player)).length > 0
            : hasPlayed(getPlayerStats(player)))
        .sort((a, b) => rankScore(getPlayerStats(b), selectedSport) - rankScore(getPlayerStats(a), selectedSport));

    useEffect(() => {
        if (location.state?.selectedSport) {
            setSelectedSport(location.state.selectedSport);
        }
    }, [location.state]);

    return (
        <div className="stats-container">
            <div className="stats">
                <SeasonPicker seasons={seasons} season={season} onPick={changeSeason} />
                <div className="stats-menu">
                    <h3 className="stats-header">League Stats</h3>
                    <div className="stats-menu-arrangement-mobile">
                        <div className="stats-sports-button-row-mobile">
                            {sportsIcon.map((sport) => (
                                <img
                                    key={sport.id}
                                    src={
                                        selectedSport === sport.id
                                            ? sport.activeIcon  // Show active icon if selected
                                            : hoveredSport === sport.id
                                                ? sport.hoverIcon   // Show hover icon if hovered
                                                : sport.defaultIcon // Otherwise, show default
                                    }
                                    className={`stat-sport-button ${selectedSport === sport.id ? "active" : ""}`}
                                    alt={sport.alt}
                                    onClick={() => {
                                        setSelectedSport(sport.id);
                                        setSelectedSchedule({ id: "season", name: `${selectedYear} Season` });
                                    }}
                                    onMouseEnter={() => setHoveredSport(sport.id)}
                                    onMouseLeave={() => setHoveredSport(null)}
                                />
                            ))}
                        </div>
                        <div className="stats-date-dropdown-mobile">
                            <GameDropdown
                                key={`${selectedYear}-${selectedSchedule.id}`}
                                games={[{ id: "season", name: `${selectedYear} Season` }, ...schedules]}
                                onGameChange={handleGameChange}
                                defaultGame={selectedSchedule.id === "season" ? { id: "season", name: selectedYear ? `${selectedYear} Season` : "Loading" } : selectedSchedule}
                                value={selectedSchedule}
                            />
                        </div>
                        <div className="stats-team-dropdown-mobile">
                            <TeamDropdown key={selectedYear} teams={teams} defaultTeamId="ALL" onTeamChange={handleTeamChange} />
                        </div>
                    </div>

                    <div className="stats-menu-arrangement-desktop">
                        <div className="stats-team-dropdown">
                            <TeamDropdown key={selectedYear} teams={teams} defaultTeamId="ALL" onTeamChange={handleTeamChange} />
                        </div>
                        <div className="stats-button-row">
                            <div className="stats-date-dropdown">
                                <GameDropdown
                                    key={`${selectedYear}-${selectedSchedule.id}`}
                                    games={[{ id: "season", name: `${selectedYear} Season` }, ...schedules]}
                                    onGameChange={handleGameChange}
                                    defaultGame={selectedSchedule.id === "season" ? { id: "season", name: selectedYear ? `${selectedYear} Season` : "Loading" } : selectedSchedule}
                                    value={selectedSchedule}
                                />
                            </div>
                            <div className="stats-sports-button-row">
                                {sportsIcon.map((sport) => (
                                    <img
                                        key={sport.id}
                                        src={
                                            selectedSport === sport.id
                                                ? sport.activeIcon  // Show active icon if selected
                                                : hoveredSport === sport.id
                                                    ? sport.hoverIcon   // Show hover icon if hovered
                                                    : sport.defaultIcon // Otherwise, show default
                                        }
                                        className={`stat-sport-button ${selectedSport === sport.id ? "active" : ""}`}
                                        alt={sport.alt}
                                        onClick={() => {
                                            setSelectedSport(sport.id);
                                            setSelectedSchedule({ id: "season", name: `${selectedYear} Season` });
                                        }}
                                        onMouseEnter={() => setHoveredSport(sport.id)}
                                        onMouseLeave={() => setHoveredSport(null)}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="stats-leaderboard-wrap">
                    <h4 className="stats-leaderboard-title">
                        {selectedTeam !== "ALL"
                            ? `Team Leaders`
                            : selectedSchedule.id !== "season"
                                ? `Game Leaders`
                                : `League Leaders`}
                    </h4>                    <div className="stats-leaderboard-row">
                        {Object.entries(getLeagueLeaders(players, selectedSport)).map(([stat, leader]) => (
                            <div key={stat} className="leaderboard-card">
                                <h5 className="stat-title">{stat}</h5>
                                <h4 className="leader-name">{leader.name}</h4>
                                <h2 className="leader-value">{leader.value}</h2>
                            </div>
                        ))}
                    </div>

                    <div className="stats-player-list">
                        {displayedStats.map((player, index) => {
                            const stats = getPlayerStats(player);
                            return (
                                <div key={player.id} className="player-card">
                                    <div className="rank">{index + 1}</div>
                                    <div className="player-info">
                                        <div className="top-row">
                                            <span className="player-name">{player.playerName}</span>
                                            <span className="player-team">
                                                {teams.find(t => t.id === playerTeam(player, selectedYear))?.abbrev || "Unknown"}
                                            </span>
                                        </div>
                                        <div className="player-stats">
                                            {Object.keys(stats).length > 0 ? (
                                                <div className="game-stats">
                                                    <p className="game-stats-text">
                                                        {getStatFields(selectedSport, selectedSchedule.id === "season")
                                                            .map(stat => {
                                                                const key = stat;
                                                                const value = stats[key] ?? 0;
                                                                const numericValue = Number(value) || 0;
                                                                const displayValue = selectedSchedule.id === "season"
                                                                    ? stat === GAMES_PLAYED
                                                                        ? Math.round(numericValue)
                                                                        : numericValue.toFixed(1)
                                                                    : Math.round(numericValue);

                                                                return `${displayValue} ${shortStat(key)}`;
                                                            })
                                                            .join(", ")
                                                        }
                                                    </p>
                                                </div>
                                            ) : (
                                                <p className="no-stats">No stats available for this game.</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="dash-border" />
                                    <div className="player-badges">
                                        {player.Age && <span className="badge">{player.Age} yrs</span>}
                                        {player.Height && <span className="badge">{player.Height}</span>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <Link to="/input-stats" className="input-stats-link">
                        <button className="input-stats-button">Input Stats</button>
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Stats;
