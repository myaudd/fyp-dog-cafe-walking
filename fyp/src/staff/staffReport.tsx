import { useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import "./staffReport.css";

type Duration = {
    dogid: string;
    dogname: string;
    totalwalk: number;
    rank: number;
}

const columnHelper = createColumnHelper<Duration>();

const StaffReport = () => {
    const navigate = useNavigate();
    const [role, setRole] =useState("");
    const [durations, setDurations] = useState<Duration[]>([]);
    const [sort, setSort] = useState<"desc" | "asc">("asc");
    const [search, setSearch] = useState("");
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");

        if (!storedUser) return;

        const user = JSON.parse(storedUser);

        if (user.role !== "staff") return;

        setRole(user.data.staffrole);
          
        const staff = user.data;

        const fetchDuration = async () => {
            const { data } = await supabase
                .from("bookingresidentdog")
                .select(`
                    residentdogid,
                    brdduration,
                    residentdog (
                        residentdogname
                    )
                `)
                .eq("brdstatus", "Completed")
                .gte("brdwalkendtime", thirtyDaysAgo.toISOString());
            
        const groupedDogs = new Map<string, Duration>();

        data?.forEach((booking: any) => {
            const dogId = booking.residentdogid;
            const dogName = booking.residentdog?.residentdogname ?? "Unknown dog";

            const [hours, minutes, seconds] = String(booking.brdduration)
                .split(":")
                .map(Number);

            const durationMinutes = hours * 60 + minutes + Math.floor(seconds / 60);

            const existingDog = groupedDogs.get(dogId);

            if (existingDog) {
                existingDog.totalwalk += durationMinutes;
            } else {
                groupedDogs.set(dogId, {
                    dogid: dogId,
                    dogname: dogName,
                    totalwalk: durationMinutes,
                    rank: 0,
                });
            }
        });
        setDurations(Array.from(groupedDogs.values()));
        }
        fetchDuration();
    }, []);

    const filteredRank = useMemo(() => {
        const ranked = [...durations]
        .sort((a, b) => b.totalwalk - a.totalwalk)   // rank1 = highest walk time
        .map((dog, index) => ({
            ...dog,
            rank: index + 1,
        }));

        const searchDogs = ranked.filter(d =>
            search === "" || d.dogname.toLowerCase().includes(search.toLowerCase())
        );

        return sort === "desc" ? searchDogs.reverse() : searchDogs;
    }, [durations, sort, search]);

    const handleSort = () => {
        if (sort === "asc") setSort("desc");
        else if (sort === "desc") setSort("asc");
    };

    const columns = useMemo(() => [
        columnHelper.accessor("rank", {
            header: "Rank",
        }),

        columnHelper.accessor("dogname", {
            header: "Name",
        }),

        columnHelper.accessor("totalwalk", {
            header: "Total Walk Duration",
        }),
    ], [sort, filteredRank.length]);

    const table = useReactTable({
        data: filteredRank,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <div className="container">
            <header className="header">
                <button
                    type="button"
                    className="profile-icon"
                    onClick={() => navigate("/staff/staffProfile")}
                    aria-label="Profile"
                >
                    👤
                </button>
            </header>

            <div className="menu-bar">
                <button 
                    className="active"
                    onClick={() => navigate("/staff/staffHome")}
                >
                    Assigned walking
                </button>
                <button onClick={() => navigate("/staff/staffManageBooking")}>
                    Manage Booking
                </button>
                <button onClick={() => navigate("/staff/walkingRecord")}>
                    Walking record
                </button>
                {role === "Manager" && (
                    <button onClick={() => navigate("/staff/staffManageProfile")}>
                        Manage profile
                    </button> 
                )} 
                <button onClick={() => navigate("/staff/staffReport")}>
                    Report
                </button>
            </div>

            <div className="search-bar">
                <input
                    type="text"
                    placeholder="Search name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="content">
                <div className="filter">
                    <p>Sort by Rank</p>
                    <button onClick={handleSort}>
                        {sort === "desc" ? "Highest walk time first" : "Lowest walk time first"}
                    </button>
                </div>

                    <div className="rank-table-container">
                    {filteredRank.length === 0 ? (
                        <p>No record found.</p>
                    ) : (
                        <table className="rank-table">
                            <thead>
                                {table.getHeaderGroups().map(headerGroup => (
                                    <tr key={headerGroup.id}>
                                        {headerGroup.headers.map(header => (
                                            <th key={header.id}>
                                                {flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext()
                                                )}
                                            </th>
                                        ))}
                                    </tr>
                                ))}
                            </thead>

                            <tbody>
                                {table.getRowModel().rows.map(row => (
                                    <tr key={row.id}>
                                        {row.getVisibleCells().map(cell => (
                                            <td key={cell.id}>
                                                {flexRender(
                                                    cell.column.columnDef.cell,
                                                    cell.getContext()
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    </div>
            </div>
        </div>
    );
};

export default StaffReport;