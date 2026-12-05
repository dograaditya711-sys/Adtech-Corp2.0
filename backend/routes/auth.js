const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { queries } = require('../database');

const router = express.Router();
const sign = (u) => jwt.sign({ id: u.id, name: u.name, email: u.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  const mail = email.toLowerCase();
  if (queries.findUserByEmail.get(mail)) return res.status(409).json({ error: 'Email is already registered' });

  const hash = await bcrypt.hash(password, 10);
  const info = queries.createUser.run(name, mail, hash);
  const user = { id: info.lastInsertRowid, name, email: mail };
  res.status(201).json({ token: sign(user), user });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = queries.findUserByEmail.get((email || '').toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.password)))
    return res.status(401).json({ error: 'Incorrect email or password' });
  const safe = { id: user.id, name: user.name, email: user.email };
  res.json({ token: sign(safe), user: safe });
});

module.exports = router;
