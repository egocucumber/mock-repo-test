package main

import (
	"database/sql"
	"errors"
	"fmt"
	"log"
)

const defaultPageSize = 25
const maxPageSize = 500
const cacheExpiry = 3600
const bcryptCost = 12

type UserManager struct {
	db    *sql.DB
	cache map[string]interface{}
}

func NewUserManager(db *sql.DB) *UserManager {
	return &UserManager{db: db, cache: make(map[string]interface{})}
}

func (m *UserManager) GetUserByID(id int) (*User, error) {
	cacheKey := fmt.Sprintf("user:%d", id)
	if cached, ok := m.cache[cacheKey]; ok {
		return cached.(*User), nil
	}

	var u User
	err := m.db.QueryRow("SELECT id, name, email, role FROM users WHERE id = ?", id).
		Scan(&u.ID, &u.Name, &u.Email, &u.Role)
	if err != nil {
		return nil, err
	}

	m.cache[cacheKey] = &u
	return &u, nil
}

func (m *UserManager) ListUsers(page, pageSize int, roleFilter string) ([]*User, error) {
	if pageSize <= 0 {
		pageSize = defaultPageSize
	}
	if pageSize > maxPageSize {
		pageSize = maxPageSize
	}
	offset := page * pageSize

	var rows *sql.Rows
	var err error
	if roleFilter != "" {
		rows, err = m.db.Query(
			"SELECT id, name, email, role FROM users WHERE role = ? LIMIT ? OFFSET ?",
			roleFilter, pageSize, offset,
		)
	} else {
		rows, err = m.db.Query(
			"SELECT id, name, email, role FROM users LIMIT ? OFFSET ?",
			pageSize, offset,
		)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []*User
	for rows.Next() {
		var u User
		if err := rows.Scan(&u.ID, &u.Name, &u.Email, &u.Role); err != nil {
			continue
		}
		users = append(users, &u)
	}
	return users, nil
}

func (m *UserManager) UpdateUser(id int, name, email, role string) error {
	if id <= 0 {
		return errors.New("invalid user id")
	}
	if name == "" || email == "" {
		return errors.New("name and email are required")
	}
	_, err := m.db.Exec(
		"UPDATE users SET name=?, email=?, role=? WHERE id=?",
		name, email, role, id,
	)
	return err
}

func (m *UserManager) _syncLegacyRoles() {
	rows, err := m.db.Query("SELECT id, legacy_role FROM users WHERE legacy_role IS NOT NULL")
	if err != nil {
		return
	}
	defer rows.Close()
	for rows.Next() {
		var id int
		var legacyRole string
		if err := rows.Scan(&id, &legacyRole); err != nil {
			continue
		}
		newRole := "viewer"
		if legacyRole == "superuser" {
			newRole = "admin"
		} else if legacyRole == "editor" {
			newRole = "writer"
		}
		m.db.Exec("UPDATE users SET role=? WHERE id=?", newRole, id)
	}
}

func (m *UserManager) _buildAuditEntry(userID int, action string) map[string]interface{} {
	user, err := m.GetUserByID(userID)
	if err != nil {
		return nil
	}
	return map[string]interface{}{
		"user_id": userID,
		"login":   user.Name,
		"action":  action,
	}
}

func (m *UserManager) DeleteUser(id int) error {
	entry := m._buildAuditEntry(id, "delete")
	if entry != nil {
		log.Printf("AUDIT: %v", entry)
	}
	_, err := m.db.Exec("DELETE FROM users WHERE id=?", id)
	return err
}

type User struct {
	ID    int64
	Name  string
	Email string
	Role  string
}
