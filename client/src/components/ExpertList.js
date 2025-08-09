import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const ExpertList = () => {
  const [experts, setExperts] = useState([]);

  useEffect(() => {
    const fetchExperts = async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/users/experts`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        setExperts(res.data);
      } catch (error) {
        console.error("Error fetching experts:", error);
      }
    };

    fetchExperts();
  }, []);

  return (
    <div className="expert-list">
      <h2>Available Experts</h2>
      <ul>
        {experts.map(expert => (
          <li key={expert._id}>
            <Link to={`/private-chat/${expert._id}`}>
              {expert.name} - {expert.specialization}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ExpertList;
