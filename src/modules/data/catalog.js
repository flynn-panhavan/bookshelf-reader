/**
 * Built-in catalog (title|author|pages|genre) used by search and recommendations.
 */

const CAT=`Dune|Frank Herbert|612|Sci-fi
Project Hail Mary|Andy Weir|476|Sci-fi
The Left Hand of Darkness|Ursula K. Le Guin|304|Sci-fi
Neuromancer|William Gibson|271|Sci-fi
Piranesi|Susanna Clarke|272|Fantasy
The Name of the Wind|Patrick Rothfuss|662|Fantasy
A Wizard of Earthsea|Ursula K. Le Guin|183|Fantasy
Sapiens|Yuval Noah Harari|464|History
Guns, Germs, and Steel|Jared Diamond|528|History
The Silk Roads|Peter Frankopan|636|History
Atomic Habits|James Clear|320|Self-help
Deep Work|Cal Newport|304|Self-help
Man’s Search for Meaning|Viktor Frankl|165|Self-help
Thinking, Fast and Slow|Daniel Kahneman|499|Science
The Selfish Gene|Richard Dawkins|360|Science
A Brief History of Time|Stephen Hawking|212|Science
Cosmos|Carl Sagan|396|Science
Pride and Prejudice|Jane Austen|432|Classic
Crime and Punishment|Fyodor Dostoevsky|671|Classic
One Hundred Years of Solitude|Gabriel García Márquez|417|Classic
The Remains of the Day|Kazuo Ishiguro|258|Literary
Normal People|Sally Rooney|266|Literary
Pachinko|Min Jin Lee|496|Literary
Gone Girl|Gillian Flynn|432|Thriller
The Girl with the Dragon Tattoo|Stieg Larsson|465|Thriller
And Then There Were None|Agatha Christie|272|Mystery
The Hound of the Baskervilles|Arthur Conan Doyle|256|Mystery
Educated|Tara Westover|334|Memoir
Born a Crime|Trevor Noah|304|Memoir
The Pragmatic Programmer|Hunt & Thomas|352|Technology
Clean Code|Robert C. Martin|464|Technology`.split('\n').map(l=>{const[title,author,pages,genre]=l.split('|');return{title,author,pages:+pages,genre}});
