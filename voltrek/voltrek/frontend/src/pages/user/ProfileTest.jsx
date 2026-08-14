import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiService from '../../services/api/apiService';

const ProfileTest = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    console.log('ProfileTest: Component mounted');
    console.log('ProfileTest: Is authenticated?', apiService.isAuthenticated());
    console.log('ProfileTest: User info:', apiService.getUserInfo());
    
    if (!apiService.isAuthenticated()) {
      console.log('ProfileTest: Not authenticated, redirecting to login');
      navigate('/login');
      return;
    }
    
    fetchProfile();
  }, [navigate]);

  const fetchProfile = async () => {
    try {
      console.log('ProfileTest: Fetching profile...');
      setLoading(true);
      const response = await apiService.getProfile();
      console.log('ProfileTest: Profile response:', response);
      
      if (response.success) {
        setProfile(response.data);
        console.log('ProfileTest: Profile loaded successfully:', response.data);
      } else {
        setError('Failed to load profile');
        console.error('ProfileTest: Profile load failed:', response);
      }
    } catch (error) {
      console.error('ProfileTest: Profile fetch error:', error);
      setError(error.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading profile...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <h1>Profile Test</h1>
      {profile ? (
        <div>
          <p>Name: {profile.first_name} {profile.last_name}</p>
          <p>Email: {profile.email}</p>
          <p>Phone: {profile.phone || 'Not set'}</p>
          <p>Vehicle: {profile.vehicle_model || 'Not set'}</p>
          <p>Range: {profile.vehicle_range || 'Not set'}</p>
        </div>
      ) : (
        <div>No profile data</div>
      )}
    </div>
  );
};

export default ProfileTest;
