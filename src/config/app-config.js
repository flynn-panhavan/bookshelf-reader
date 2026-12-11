/**
 * App-level settings that are not secret.
 *
 * ADMIN_EMAIL    The one account that is the administrator. Every other account is a normal user.
 *                The same address is written into data/database.rules.json, which is what really enforces it.
 * FB_DEFAULTS    Values guessed from the database address, used to pre-fill the connection form.
 *                The API key and App ID cannot be guessed: the administrator pastes them from the
 *                Firebase console (Project settings, Your apps, Web app, firebaseConfig).
 */

const ADMIN_EMAIL='panha.flynnman@gmail.com';

const DB_URL='https://book-shelf-reader-2989c-default-rtdb.firebaseio.com';

const FB_DEFAULTS={
 authDomain:'book-shelf-reader-2989c.firebaseapp.com',
 databaseURL:DB_URL,
 projectId:'book-shelf-reader-2989c'
};

/* Fields of a Firebase web config, in the order the form shows them: [key, label, required] */
const FB_FIELDS=[
 ['apiKey','API key',1],
 ['authDomain','Auth domain',1],
 ['databaseURL','Database URL',1],
 ['projectId','Project ID',1],
 ['appId','App ID',1],
 ['storageBucket','Storage bucket',0],
 ['messagingSenderId','Messaging sender ID',0]
];

const CFG_KEY='bookshelf.firebaseConfig';
