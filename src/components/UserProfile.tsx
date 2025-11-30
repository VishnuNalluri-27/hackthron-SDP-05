import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { User, Mail, Shield, Edit2, Check, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function UserProfile() {
  const { user, progress } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(user?.name || '');
  const [updateMessage, setUpdateMessage] = useState('');

  if (!user) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <p className="text-gray-600">Please sign in to view your profile.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleSave = () => {
    // In a real implementation, this would update the user profile
    setUpdateMessage('Profile updated successfully!');
    setIsEditing(false);
    setTimeout(() => setUpdateMessage(''), 3000);
  };

  const handleCancel = () => {
    setEditedName(user.name);
    setIsEditing(false);
  };

  const roleConfig: Record<string, { label: string; color: string; bg: string }> = {
    citizen: { label: 'Citizen', color: 'text-blue-700', bg: 'bg-blue-100' },
    educator: { label: 'Educator', color: 'text-green-700', bg: 'bg-green-100' },
    admin: { label: 'Administrator', color: 'text-red-700', bg: 'bg-red-100' },
    legal_expert: { label: 'Legal Expert', color: 'text-purple-700', bg: 'bg-purple-100' }
  };

  const currentRole = roleConfig[user.role] || roleConfig.citizen;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>User Profile</CardTitle>
          <CardDescription>Manage your account information and preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Profile Header */}
          <div className="flex items-center space-x-4">
            <Avatar className="w-20 h-20">
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-2xl">
                {user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="text-xl font-semibold">{user.name}</h3>
              <p className="text-gray-600">{user.email}</p>
              <Badge className={`mt-2 ${currentRole.bg} ${currentRole.color}`}>
                <Shield className="w-3 h-3 mr-1" />
                {currentRole.label}
              </Badge>
            </div>
          </div>

          {updateMessage && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
              {updateMessage}
            </div>
          )}

          {/* Profile Information */}
          <div className="space-y-4">
            <h4 className="font-semibold text-lg">Account Information</h4>
            
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <div className="flex items-center space-x-2">
                <Input
                  id="name"
                  type="text"
                  value={isEditing ? editedName : user.name}
                  onChange={(e) => setEditedName(e.target.value)}
                  disabled={!isEditing}
                  className={!isEditing ? 'bg-gray-50' : ''}
                />
                {!isEditing ? (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                ) : (
                  <div className="flex space-x-2">
                    <Button
                      variant="default"
                      size="icon"
                      onClick={handleSave}
                    >
                      <Check className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleCancel}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={user.email}
                disabled
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500">Email cannot be changed</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Input
                id="role"
                type="text"
                value={currentRole.label}
                disabled
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500">Contact admin to change your role</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                type="text"
                value={user.id}
                disabled
                className="bg-gray-50 text-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Learning Statistics */}
      {progress && (
        <Card>
          <CardHeader>
            <CardTitle>Learning Statistics</CardTitle>
            <CardDescription>Your progress and achievements</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-3xl font-bold text-blue-600">{progress.totalQuizzes}</div>
                <div className="text-sm text-gray-600 mt-1">Quizzes Taken</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-3xl font-bold text-green-600">
                  {Math.round(progress.averageScore)}%
                </div>
                <div className="text-sm text-gray-600 mt-1">Average Score</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-3xl font-bold text-purple-600">{progress.badges.length}</div>
                <div className="text-sm text-gray-600 mt-1">Badges Earned</div>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <div className="text-3xl font-bold text-orange-600">
                  {Math.round((progress.framework + progress.rights + progress.duties) / 3)}%
                </div>
                <div className="text-sm text-gray-600 mt-1">Content Progress</div>
              </div>
            </div>

            {progress.badges.length > 0 && (
              <div className="mt-6">
                <h4 className="font-semibold mb-3">Your Badges</h4>
                <div className="flex flex-wrap gap-2">
                  {progress.badges.map((badge, index) => (
                    <Badge key={index} variant="secondary" className="text-sm py-2 px-3">
                      🏆 {badge}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Account Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Account Settings</CardTitle>
          <CardDescription>Manage your account preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h4 className="font-medium">Account Created</h4>
              <p className="text-sm text-gray-600">
                {progress?.createdAt ? new Date(progress.createdAt).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : 'Recently'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h4 className="font-medium">Last Activity</h4>
              <p className="text-sm text-gray-600">
                {progress?.updatedAt ? new Date(progress.updatedAt).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : 'Today'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t">
            <p className="text-sm text-gray-600 mb-4">
              Need help with your account? Contact our support team.
            </p>
            <Button variant="outline" className="w-full">
              Contact Support
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
