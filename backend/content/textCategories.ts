// Text categories. The player sees a clue (often with a blank) and types the answer.
//
// One line per question:   "Clue => Answer | other accepted answer | ..."
//
// The kinds:
//   blank      fill in the ____
//   clue       answer the clue
//   emoji      say what the emojis mean
//   link       what do these things have in common?
//   number     the answer is a number. Write it in digits, "seven" is then accepted by itself
//   scramble   write only the answer (one word), the game mixes the letters. If they also spell another word, accept it too
//   vowels     write only the answer, the game takes the vowels out

export type TextCategory = {
    id: string;
    name: string;
    prompt: string;
    kind: "blank" | "clue" | "emoji" | "scramble" | "vowels" | "link" | "number";
    items: string[];
};

export const textCategories: TextCategory[] = [
    {
        id: "movie-quotes", name: "Movie Quotes", prompt: "Complete the movie quote", kind: "blank",
        items: [
            "May the ____ be with you => Force", "I'll be ____ => back", "Here's looking at you, ____ => kid", "You can't handle the ____ => truth", "I see dead ____ => people",
            "Houston, we have a ____ => problem", "There's no place like ____ => home", "Life is like a box of ____ => chocolates", "You're gonna need a bigger ____ => boat",
            "Say hello to my little ____ => friend", "Just keep ____ => swimming", "To infinity and ____ => beyond", "Why so ____? => serious", "I am your ____ => father",
            "Show me the ____ => money", "You had me at ____ => hello", "Nobody puts Baby in a ____ => corner", "I feel the need, the need for ____ => speed", "E.T. phone ____ => home",
            "Hasta la vista, ____ => baby", "I'm the king of the ____ => world", "Keep your friends close, but your ____ closer => enemies", "My ____. (Gollum) => precious",
            "Roads? Where we're going, we don't need ____ => roads", "I'm gonna make him an offer he can't ____ => refuse", "The first rule of ____ Club => Fight",
            "You is kind, you is smart, you is ____ => important", "There's no crying in ____ => baseball", "Elementary, my dear ____ => Watson", "Bond. ____ Bond. => James",
            "Shaken, not ____ => stirred", "Wax on, wax ____ => off", "They may take our lives, but they'll never take our ____ => freedom", "Frankly, my dear, I don't give a ____ => damn",
            "I love the smell of ____ in the morning => napalm", "Toto, I've a feeling we're not in ____ anymore => Kansas", "You shall not ____ => pass", "I'll have what she's ____ => having",
            "With great power comes great ____ => responsibility", "On Wednesdays we wear ____ => pink", "Inconceivable! You keep using that ____ => word", "Go ahead, make my ____ => day",
        ],
    },
    {
        id: "idioms", name: "Idioms & Sayings", prompt: "Complete the saying", kind: "blank",
        items: [
            "A penny for your ____ => thoughts", "Actions speak louder than ____ => words", "Barking up the wrong ____ => tree", "Bite the ____ => bullet", "Don't cry over spilled ____ => milk",
            "Every cloud has a silver ____ => lining", "Kill two birds with one ____ => stone", "Let the cat out of the ____ => bag", "The ball is in your ____ => court", "Once in a blue ____ => moon",
            "When pigs ____ => fly", "A bird in the hand is worth two in the ____ => bush", "The early bird catches the ____ => worm | worms", "Don't judge a book by its ____ => cover", "Break a ____ => leg",
            "Raining cats and ____ => dogs", "Piece of ____ => cake", "Spill the ____ => beans | tea", "Under the ____ (feeling ill) => weather", "Hit the nail on the ____ => head",
            "Rome wasn't built in a ____ => day", "When in Rome, do as the ____ do => Romans", "Curiosity killed the ____ => cat", "The apple doesn't fall far from the ____ => tree", "Beggars can't be ____ => choosers",
            "Better late than ____ => never", "An apple a day keeps the ____ away => doctor", "Two wrongs don't make a ____ => right", "The pen is mightier than the ____ => sword", "Blood is thicker than ____ => water",
            "Don't put all your eggs in one ____ => basket", "Practice makes ____ => perfect", "Too many cooks spoil the ____ => broth | soup", "You can't teach an old dog new ____ => tricks", "The elephant in the ____ => room",
            "Cost an arm and a ____ => leg", "Burning the midnight ____ => oil", "A watched pot never ____ => boils", "People in glass houses shouldn't throw ____ => stones | rocks", "Where there's smoke, there's ____ => fire",
            "Don't count your chickens before they ____ => hatch", "It takes two to ____ => tango", "Bull in a ____ shop => china", "Beat around the ____ => bush",
        ],
    },
    {
        id: "slogans", name: "Slogans", prompt: "Which brand is this?", kind: "clue",
        items: [
            "Just Do It => Nike", "I'm Lovin' It => McDonald's | McDonalds", "Think Different => Apple", "Finger Lickin' Good => KFC | Kentucky Fried Chicken", "Have It Your Way => Burger King",
            "Eat Fresh => Subway", "Melts in Your Mouth, Not in Your Hands => M&M's | M and Ms | M&M", "Taste the Rainbow => Skittles", "Have a Break => Kit Kat | KitKat", "The Happiest Place on Earth => Disneyland | Disney",
            "Red ____ Gives You Wings => Red Bull | Bull", "Because You're Worth It => L'Oréal | Loreal", "The Ultimate Driving Machine => BMW", "They're Gr-r-reat! => Frosted Flakes | Tony the Tiger", "Snap! Crackle! Pop! => Rice Krispies",
            "Breakfast of Champions => Wheaties", "Like a Good Neighbor => State Farm", "You're in Good Hands => Allstate", "15 Minutes Could Save You 15% => Geico", "Can You Hear Me Now? => Verizon",
            "America Runs on ____ => Dunkin | Dunkin Donuts", "Live Más => Taco Bell", "Open Happiness => Coca-Cola | Coke", "Maybe She's Born With It => Maybelline", "The Best a Man Can Get => Gillette",
            "Expect More. Pay Less. => Target", "Save Money. Live Better. => Walmart", "Impossible Is Nothing => Adidas", "Betcha Can't Eat Just One => Lay's | Lays", "Once You Pop, the Fun Don't Stop => Pringles",
            "It Keeps Going and Going => Energizer | Energizer Bunny", "A Diamond Is Forever => De Beers", "What's in Your Wallet? => Capital One", "Don't Leave Home Without It => American Express | Amex", "The Quicker Picker Upper => Bounty",
            "Eat Mor Chikin => Chick-fil-A | Chick fil a", "We Have the Meats => Arby's | Arbys", "Better Ingredients. Better Pizza. => Papa John's | Papa Johns", "What's in the box? You're not you when you're hungry => Snickers", "Belong Anywhere => Airbnb",
            "Have you driven one lately? (trucks) => Ford", "Let's Go Places => Toyota",
        ],
    },
    {
        id: "world-capitals", name: "World Capitals", prompt: "Name the capital city", kind: "clue",
        items: [
            "France => Paris", "Germany => Berlin", "Italy => Rome", "Spain => Madrid", "Portugal => Lisbon", "United Kingdom => London", "Ireland => Dublin", "Netherlands => Amsterdam", "Belgium => Brussels",
            "Austria => Vienna", "Switzerland => Bern | Berne", "Sweden => Stockholm", "Norway => Oslo", "Denmark => Copenhagen", "Finland => Helsinki", "Iceland => Reykjavik", "Poland => Warsaw", "Czech Republic => Prague",
            "Hungary => Budapest", "Greece => Athens", "Turkey => Ankara", "Russia => Moscow", "Ukraine => Kyiv | Kiev", "Egypt => Cairo", "Kenya => Nairobi", "Morocco => Rabat", "Nigeria => Abuja",
            "Japan => Tokyo", "China => Beijing | Peking", "South Korea => Seoul", "North Korea => Pyongyang", "India => New Delhi | Delhi", "Thailand => Bangkok", "Vietnam => Hanoi", "Philippines => Manila", "Indonesia => Jakarta",
            "Australia => Canberra", "New Zealand => Wellington", "Canada => Ottawa", "Mexico => Mexico City", "Cuba => Havana", "Brazil => Brasília", "Argentina => Buenos Aires", "Chile => Santiago", "Peru => Lima",
            "Colombia => Bogotá", "United States => Washington D.C. | Washington | DC", "Iraq => Baghdad", "Iran => Tehran", "Saudi Arabia => Riyadh",
        ],
    },
    {
        id: "album-covers", name: "Album Titles", prompt: "Fill in the missing word on the album cover", kind: "blank",
        items: [
            "The Beatles - Abbey ____ => Road", "Pink Floyd - The Dark Side of the ____ => Moon", "Michael Jackson - ____ (1982) => Thriller", "Fleetwood Mac - ____ (1977) => Rumours | Rumors", "Nirvana - ____mind => Never | Nevermind",
            "Prince - Purple ____ => Rain", "The Beatles - Sgt. Pepper's Lonely ____ Club Band => Hearts", "Eagles - Hotel ____ => California", "Bruce Springsteen - Born in the ____ => USA | U.S.A.", "AC/DC - Back in ____ => Black",
            "Guns N' Roses - Appetite for ____ => Destruction", "Green Day - American ____ => Idiot", "Pink Floyd - The ____ => Wall", "U2 - The ____ Tree => Joshua", "Led Zeppelin - Houses of the ____ => Holy", "The Rolling Stones - Sticky ____ => Fingers",
            "Beyoncé - ____ (2016, yellow dress) => Lemonade", "Adele - ____ (2011, 'Rolling in the Deep') => 21 | twenty one", "Taylor Swift - ____ (2014, named after a year) => 1989", "Taylor Swift - The Tortured ____ Department => Poets", "Kendrick Lamar - To Pimp a ____ => Butterfly", "Kanye West - The College ____ => Dropout",
            "Lauryn Hill - The ____ of Lauryn Hill => Miseducation", "Alanis Morissette - Jagged Little ____ => Pill", "Radiohead - OK ____ => Computer", "Oasis - (What's the Story) Morning ____? => Glory", "Metallica - Master of ____ => Puppets", "Red Hot Chili Peppers - Blood Sugar ____ Magik => Sex",
            "Queen - A Night at the ____ => Opera", "David Bowie - The Rise and Fall of ____ Stardust => Ziggy", "Meat Loaf - Bat Out of ____ => Hell", "Carole King - ____ (1971) => Tapestry", "The Beach Boys - Pet ____ => Sounds", "Bob Dylan - Highway 61 ____ => Revisited",
            "Billie Eilish - When We All Fall ____, Where Do We Go? => Asleep", "Olivia Rodrigo - ____ (2021, 'Drivers License') => Sour", "Dr. Dre - The ____ (1992) => Chronic", "Eminem - The Marshall Mathers ____ => LP", "Amy Winehouse - Back to ____ => Black", "Coldplay - A Rush of ____ to the Head => Blood",
            "Linkin Park - Hybrid ____ => Theory", "My Chemical Romance - The Black ____ => Parade", "Simon & Garfunkel - Bridge over Troubled ____ => Water",
        ],
    },
    {
        id: "movie-titles", name: "Movie Titles", prompt: "Fill in the missing word", kind: "blank",
        items: [
            "The Silence of the ____ => Lambs", "Raiders of the Lost ____ => Ark", "The Shawshank ____ => Redemption", "Saving Private ____ => Ryan", "Forrest ____ => Gump", "Jurassic ____ => Park | World", "Back to the ____ => Future",
            "The Lord of the ____ => Rings", "Pirates of the ____ => Caribbean", "Guardians of the ____ => Galaxy", "Finding ____ => Nemo | Dory", "The Lion ____ => King", "Beauty and the ____ => Beast", "Toy ____ => Story", "Monsters, ____ => Inc | Incorporated",
            "Gone with the ____ => Wind", "Singin' in the ____ => Rain", "The Wizard of ____ => Oz", "One Flew Over the ____ Nest => Cuckoo's | Cuckoo", "A Clockwork ____ => Orange", "2001: A Space ____ => Odyssey", "The Blair ____ Project => Witch",
            "A Nightmare on ____ Street => Elm", "The Texas ____ Massacre => Chainsaw", "Ferris Bueller's ____ Off => Day", "The Breakfast ____ => Club", "Dirty ____ => Dancing", "Pretty ____ => Woman", "Mean ____ => Girls", "Legally ____ => Blonde",
            "The Devil Wears ____ => Prada", "Slumdog ____ => Millionaire", "No Country for Old ____ => Men", "The Grand ____ Hotel => Budapest", "Mad Max: ____ Road => Fury", "Everything Everywhere All at ____ => Once", "Crazy Rich ____ => Asians", "Crouching Tiger, Hidden ____ => Dragon",
            "The Good, the Bad and the ____ => Ugly", "Eternal Sunshine of the Spotless ____ => Mind", "Willy Wonka & the ____ Factory => Chocolate", "Honey, I Shrunk the ____ => Kids", "Home ____ => Alone", "Mrs. ____ (Robin Williams, 1993) => Doubtfire",
        ],
    },
    {
        id: "popular-books", name: "Popular Books", prompt: "Fill in the missing word", kind: "blank",
        items: [
            "To Kill a ____ => Mockingbird", "The Great ____ => Gatsby", "Pride and ____ => Prejudice", "The Catcher in the ____ => Rye", "Lord of the ____ (Golding) => Flies", "Animal ____ => Farm", "Brave New ____ => World", "Of Mice and ____ => Men",
            "The Grapes of ____ => Wrath", "War and ____ => Peace", "Crime and ____ => Punishment", "A Tale of Two ____ => Cities", "Great ____ (Dickens) => Expectations", "Wuthering ____ => Heights", "Moby-____ => Dick", "The Old Man and the ____ => Sea",
            "The Hunger ____ => Games", "The Da Vinci ____ => Code", "The Girl with the Dragon ____ => Tattoo", "Gone ____ (Gillian Flynn) => Girl", "Fifty Shades of ____ => Grey | Gray", "The Handmaid's ____ => Tale", "The Kite ____ => Runner", "Life of ____ => Pi",
            "The Fault in Our ____ => Stars", "The Very Hungry ____ => Caterpillar", "Where the Wild ____ Are => Things", "Green Eggs and ____ => Ham", "The Cat in the ____ => Hat", "Goodnight ____ => Moon", "Charlotte's ____ => Web", "Charlie and the ____ Factory => Chocolate",
            "James and the Giant ____ => Peach", "The Lion, the Witch and the ____ => Wardrobe", "Diary of a Wimpy ____ => Kid", "Harry Potter and the Goblet of ____ => Fire", "Harry Potter and the Prisoner of ____ => Azkaban", "The Hitchhiker's Guide to the ____ => Galaxy",
            "Do Androids Dream of Electric ____? => Sheep", "Fahrenheit ____ => 451 | four fifty one | four hundred fifty one", "Where the Crawdads ____ => Sing", "Little ____ (Alcott) => Women", "The Picture of Dorian ____ => Gray | Grey", "Alice's Adventures in ____ => Wonderland",
        ],
    },
    {
        id: "famous-sidekicks", name: "Famous Sidekicks", prompt: "Name the sidekick or partner", kind: "clue",
        items: [
            "Batman => Robin", "Sherlock Holmes => Watson | Dr Watson | John Watson", "Han Solo => Chewbacca | Chewie", "Mario => Luigi", "Shrek => Donkey", "Woody (Toy Story) => Buzz Lightyear | Buzz", "Don Quixote => Sancho Panza | Sancho",
            "Frodo => Sam | Samwise Gamgee | Samwise", "Fred Flintstone => Barney Rubble | Barney", "SpongeBob => Patrick Star | Patrick", "Shaggy => Scooby-Doo | Scooby", "Harry Potter (red-haired best friend) => Ron Weasley | Ron", "The Lone Ranger => Tonto",
            "Captain Kirk (pointy ears) => Spock | Mr Spock", "Simba (the warthog) => Pumbaa", "Simba (the meerkat) => Timon", "Aladdin (the monkey) => Abu", "Olaf's queen friend with ice powers => Elsa", "Calvin (the tiger) => Hobbes", "Charlie Brown (the dog) => Snoopy",
            "Wallace => Gromit", "Tintin => Snowy", "Ash Ketchum => Pikachu", "Sonic => Tails", "Banjo => Kazooie", "Link (the fairy) => Navi", "Peter Griffin (the dog) => Brian | Brian Griffin", "Rick Sanchez => Morty | Morty Smith", "Bill S. Preston => Ted | Ted Logan",
            "Wayne Campbell => Garth | Garth Algar", "Walter White => Jesse Pinkman | Jesse", "Michael Knight (the car) => KITT", "Starsky => Hutch", "Thelma => Louise", "Laurel => Hardy", "Abbott => Costello", "Bonnie => Clyde", "Tom (the mouse) => Jerry", "Pinky => The Brain | Brain",
            "Mike Wazowski => Sulley | Sully", "Lilo => Stitch", "Captain Hook => Smee | Mr Smee", "Dr. Evil => Mini-Me", "Bert => Ernie", "R2-D2 => C-3PO | C3PO | Threepio",
        ],
    },
    {
        id: "periodic-table", name: "Periodic Table", prompt: "Name the element", kind: "clue",
        items: [
            "H => Hydrogen", "He => Helium", "Li => Lithium", "Be => Beryllium", "B => Boron", "C => Carbon", "N => Nitrogen", "O => Oxygen", "F => Fluorine", "Ne => Neon", "Na => Sodium", "Mg => Magnesium", "Al => Aluminum | Aluminium", "Si => Silicon",
            "P => Phosphorus", "S => Sulfur | Sulphur", "Cl => Chlorine", "Ar => Argon", "K => Potassium", "Ca => Calcium", "Ti => Titanium", "Cr => Chromium", "Mn => Manganese", "Fe => Iron", "Co => Cobalt", "Ni => Nickel", "Cu => Copper", "Zn => Zinc",
            "As => Arsenic", "Br => Bromine", "Kr => Krypton", "Ag => Silver", "Sn => Tin", "I => Iodine", "Xe => Xenon", "W => Tungsten", "Pt => Platinum", "Au => Gold", "Hg => Mercury", "Pb => Lead", "Rn => Radon", "Ra => Radium", "U => Uranium", "Pu => Plutonium",
        ],
    },
    {
        id: "secret-identities", name: "Superheroes", prompt: "Name the hero or villain", kind: "clue",
        items: [
            "Bruce Wayne => Batman", "Clark Kent => Superman", "Peter Parker => Spider-Man | Spiderman", "Tony Stark => Iron Man", "Steve Rogers => Captain America | Cap", "Bruce Banner => The Hulk | Hulk", "Diana Prince => Wonder Woman", "Barry Allen => The Flash | Flash",
            "Arthur Curry => Aquaman", "Natasha Romanoff => Black Widow", "Clint Barton => Hawkeye", "T'Challa => Black Panther", "Wade Wilson => Deadpool", "Logan / James Howlett => Wolverine", "Charles Xavier => Professor X", "Erik Lehnsherr => Magneto", "Matt Murdock => Daredevil",
            "Stephen Strange => Doctor Strange | Dr Strange", "Scott Lang => Ant-Man", "Peter Quill => Star-Lord", "Wanda Maximoff => Scarlet Witch", "Carol Danvers => Captain Marvel", "Oliver Queen => Green Arrow", "Hal Jordan => Green Lantern", "Selina Kyle => Catwoman", "Dick Grayson => Robin | Nightwing",
            "Barbara Gordon => Batgirl | Oracle", "Oswald Cobblepot => The Penguin | Penguin", "Edward Nygma => The Riddler | Riddler", "Harvey Dent => Two-Face", "Harleen Quinzel => Harley Quinn", "Pamela Isley => Poison Ivy", "Victor Fries => Mr. Freeze | Mister Freeze", "Jonathan Crane => Scarecrow",
            "Norman Osborn => Green Goblin", "Otto Octavius => Doctor Octopus | Doc Ock", "Eddie Brock => Venom", "Johnny Storm => Human Torch", "Ben Grimm => The Thing | Thing", "Reed Richards => Mr. Fantastic | Mister Fantastic", "Sue Storm => Invisible Woman | Invisible Girl", "Ororo Munroe => Storm",
            "Scott Summers => Cyclops", "Raven Darkhölme => Mystique", "Frank Castle => The Punisher | Punisher", "Marc Spector => Moon Knight", "Sam Wilson => Falcon | Captain America", "Bucky Barnes => Winter Soldier",
        ],
    },
    {
        id: "tv-shows", name: "TV Shows", prompt: "Fill in the missing word", kind: "blank",
        items: [
            "Breaking ____ => Bad", "Game of ____ => Thrones", "Stranger ____ => Things", "Grey's ____ => Anatomy", "The Big Bang ____ => Theory", "How I Met Your ____ => Mother", "The Walking ____ => Dead", "Orange Is the New ____ => Black",
            "The Golden ____ => Girls", "Arrested ____ => Development", "Parks and ____ => Recreation | Rec", "Curb Your ____ => Enthusiasm", "Saturday Night ____ => Live", "Sex and the ____ => City", "Desperate ____ => Housewives", "The West ____ => Wing",
            "House of ____ (Kevin Spacey) => Cards", "Better Call ____ => Saul", "Peaky ____ => Blinders", "Downton ____ => Abbey", "Law & ____ => Order", "Dancing with the ____ => Stars", "Wheel of ____ => Fortune", "The Price Is ____ => Right",
            "Family ____ (Steve Harvey hosts) => Feud", "Who Wants to Be a ____? => Millionaire", "America's Got ____ => Talent", "Everybody Loves ____ => Raymond", "The Fresh Prince of ____ => Bel-Air", "Two and a Half ____ => Men", "It's Always Sunny in ____ => Philadelphia",
            "Modern ____ => Family", "Schitt's ____ => Creek", "Ted ____ => Lasso", "Squid ____ => Game", "Black ____ (Charlie Brooker) => Mirror", "The Great British ____ Off => Bake | Baking", "Little House on the ____ => Prairie", "Buffy the ____ Slayer => Vampire", "Sons of ____ => Anarchy",
            "Pretty Little ____ => Liars", "Only Murders in the ____ => Building", "The Queen's ____ => Gambit", "Keeping Up with the ____ => Kardashians", "The Twilight ____ => Zone",
        ],
    },
    {
        id: "song-titles", name: "Song Titles", prompt: "Fill in the missing word of the title", kind: "blank",
        items: [
            "Queen - Bohemian ____ => Rhapsody", "Michael Jackson - Billie ____ => Jean", "Journey - Don't Stop ____ => Believin' | Believing", "ABBA - Dancing ____ => Queen", "Bon Jovi - Livin' on a ____ => Prayer", "Whitney Houston - I Will Always ____ You => Love", "Nirvana - Smells Like Teen ____ => Spirit",
            "Guns N' Roses - Sweet Child o' ____ => Mine", "Led Zeppelin - Stairway to ____ => Heaven", "Eagles - Hotel ____ => California", "The Beatles - Hey ____ => Jude", "The Beatles - Here Comes the ____ => Sun", "The Beatles - Yellow ____ => Submarine", "Survivor - Eye of the ____ => Tiger",
            "Toto - ____ (1982) => Africa", "Neil Diamond - Sweet ____ => Caroline", "Britney Spears - ...Baby One More ____ => Time", "Backstreet Boys - I Want It That ____ => Way", "Beyoncé - Single ____ => Ladies", "Lady Gaga - Poker ____ => Face", "Taylor Swift - Shake It ____ => Off",
            "Adele - Rolling in the ____ => Deep", "Mark Ronson & Bruno Mars - Uptown ____ => Funk", "Ed Sheeran - Shape of ____ => You", "The Weeknd - Blinding ____ => Lights", "Billie Eilish - Bad ____ => Guy", "Miley Cyrus - Wrecking ____ => Ball", "Katy Perry - Teenage ____ => Dream", "Eminem - Lose ____ => Yourself",
            "The Killers - Mr. ____ => Brightside", "The Rolling Stones - Paint It ____ => Black", "Prince - Purple ____ => Rain", "Bruce Springsteen - Born to ____ => Run", "AC/DC - Highway to ____ => Hell", "Deep Purple - Smoke on the ____ => Water", "Gloria Gaynor - I Will ____ => Survive", "Bee Gees - Stayin' ____ => Alive",
            "Cyndi Lauper - Girls Just Want to Have ____ => Fun", "Rick Astley - Never Gonna Give You ____ => Up", "Johnny Cash - Ring of ____ => Fire", "Bob Marley - No Woman, No ____ => Cry", "Simon & Garfunkel - The Sound of ____ => Silence", "Elton John - Tiny ____ => Dancer", "Don McLean - American ____ => Pie", "Dolly Parton - 9 to ____ => 5 | five",
        ],
    },
    {
        id: "state-capitals", name: "U.S. State Capitals", prompt: "Name the state capital", kind: "clue",
        items: [
            "Alabama => Montgomery", "Alaska => Juneau", "Arizona => Phoenix", "Arkansas => Little Rock", "California => Sacramento", "Colorado => Denver", "Connecticut => Hartford", "Delaware => Dover", "Florida => Tallahassee", "Georgia => Atlanta", "Hawaii => Honolulu", "Idaho => Boise",
            "Illinois => Springfield", "Indiana => Indianapolis", "Iowa => Des Moines", "Kansas => Topeka", "Kentucky => Frankfort", "Louisiana => Baton Rouge", "Maine => Augusta", "Maryland => Annapolis", "Massachusetts => Boston", "Michigan => Lansing", "Minnesota => Saint Paul | St Paul",
            "Mississippi => Jackson", "Missouri => Jefferson City", "Montana => Helena", "Nebraska => Lincoln", "Nevada => Carson City", "New Hampshire => Concord", "New Jersey => Trenton", "New Mexico => Santa Fe", "New York => Albany", "North Carolina => Raleigh", "North Dakota => Bismarck", "Ohio => Columbus",
            "Oregon => Salem", "Pennsylvania => Harrisburg", "Rhode Island => Providence", "South Carolina => Columbia", "Tennessee => Nashville", "Texas => Austin", "Utah => Salt Lake City", "Virginia => Richmond", "Washington => Olympia", "Wisconsin => Madison",
        ],
    },
    {
        id: "sports-teams", name: "Sports Teams", prompt: "Name the team", kind: "clue",
        items: [
            "Dallas (NFL) => Cowboys", "Green Bay (NFL) => Packers", "Pittsburgh (NFL) => Steelers", "New England (NFL) => Patriots | Pats", "Kansas City (NFL) => Chiefs", "Philadelphia (NFL) => Eagles", "San Francisco (NFL) => 49ers | Niners | forty niners", "Chicago (NFL) => Bears", "Buffalo (NFL) => Bills",
            "Miami (NFL) => Dolphins", "Seattle (NFL) => Seahawks", "Denver (NFL) => Broncos", "Baltimore (NFL) => Ravens", "Minnesota (NFL) => Vikings", "New Orleans (NFL) => Saints", "Detroit (NFL) => Lions",
            "Los Angeles (NBA, purple and gold) => Lakers", "Boston (NBA) => Celtics", "Chicago (NBA) => Bulls", "Golden State (NBA) => Warriors", "Miami (NBA) => Heat", "New York (NBA, plays in Manhattan) => Knicks | Knickerbockers", "San Antonio (NBA) => Spurs", "Toronto (NBA) => Raptors", "Milwaukee (NBA) => Bucks", "Dallas (NBA) => Mavericks | Mavs",
            "Denver (NBA) => Nuggets", "Phoenix (NBA) => Suns", "Orlando (NBA) => Magic", "New York (MLB, plays in the Bronx) => Yankees", "New York (MLB, plays in Queens) => Mets", "Boston (MLB) => Red Sox", "Chicago (MLB, Wrigley Field) => Cubs", "Los Angeles (MLB, National League) => Dodgers", "St. Louis (MLB) => Cardinals | Cards",
            "Houston (MLB) => Astros", "Atlanta (MLB) => Braves", "Toronto (MLB) => Blue Jays | Jays", "San Diego (MLB) => Padres", "Toronto (NHL) => Maple Leafs | Leafs", "Montreal (NHL) => Canadiens | Habs", "Boston (NHL) => Bruins", "Chicago (NHL) => Blackhawks", "Pittsburgh (NHL) => Penguins | Pens", "Detroit (NHL) => Red Wings | Wings",
        ],
    },
    {
        id: "disney", name: "Disney", prompt: "Name the Disney or Pixar character or movie", kind: "clue",
        items: [
            "She loses a glass slipper => Cinderella", "She bites a poisoned apple => Snow White", "Mermaid who wants legs => Ariel", "Elephant who can fly => Dumbo", "Fawn whose mother is shot => Bambi", "Puppet whose nose grows => Pinocchio", "Princess with very long, magical hair => Rapunzel", "Cub who becomes king => Simba",
            "He killed Mufasa => Scar", "Blue genie's master => Aladdin", "Princess with a pet tiger => Jasmine", "Bookworm who loves a beast => Belle", "The talking candlestick => Lumiere", "The talking clock => Cogsworth", "She disguises herself as a soldier => Mulan", "Mulan's little dragon => Mushu",
            "Villain who wants a Dalmatian coat => Cruella de Vil | Cruella", "Sea witch with tentacles => Ursula", "Sleeping Beauty's evil fairy => Maleficent", "Tiny fairy in Peter Pan => Tinker Bell | Tink", "Boy who never grows up => Peter Pan", "Honey-loving bear => Winnie the Pooh | Pooh", "Pooh's gloomy donkey => Eeyore", "Pooh's bouncy friend => Tigger",
            "Mickey's girlfriend => Minnie Mouse | Minnie", "Mickey's pet dog => Pluto", "Duck in a sailor suit => Donald Duck | Donald", "Snowman who likes warm hugs => Olaf", "Elsa's younger sister => Anna", "Kristoff's reindeer => Sven", "Toy cowboy with a snake in his boot => Woody", "Toy Story's nervous green dinosaur => Rex",
            "Forgetful blue fish => Dory", "Red race car, number 95 => Lightning McQueen | McQueen", "Rusty tow truck => Mater | Tow Mater", "Rat who can cook => Remy | Ratatouille", "Trash-compacting robot => WALL-E", "Raised by wolves in the jungle => Mowgli", "Relaxed bear in The Jungle Book => Baloo", "Blue alien also called Experiment 626 => Stitch",
            "She sails to restore the heart of Te Fiti => Moana", "Demigod with a magic fish hook => Maui", "Boy who visits the Land of the Dead => Miguel | Miguel Rivera | Coco", "Colombian family, magical house (movie) => Encanto", "House lifted by balloons (movie) => Up",
        ],
    },
    {
        id: "video-games", name: "Video Games", prompt: "Name the game or character", kind: "clue",
        items: [
            "Mustached plumber in a red cap => Mario | Super Mario", "Fast blue hedgehog => Sonic | Sonic the Hedgehog", "Yellow circle that eats dots => Pac-Man", "Falling blocks make lines => Tetris", "Mining and building with blocks => Minecraft", "Hero with a green tunic and Master Sword => Link | Zelda", "Princess of Hyrule => Zelda | Princess Zelda",
            "Ape who throws barrels => Donkey Kong", "Mario's green dinosaur => Yoshi", "Spiky turtle king who fights Mario => Bowser | King Koopa", "Pink puffball who inhales enemies => Kirby", "Archaeologist with twin pistols => Lara Croft | Tomb Raider", "Master Chief's series => Halo", "Kratos, Spartan warrior (series) => God of War", "Battle royale with a Battle Bus => Fortnite",
            "Gotta catch 'em all => Pokémon", "Spot the impostor on a spaceship => Among Us", "Slingshots versus green pigs => Angry Birds", "Match sweets on your phone => Candy Crush | Candy Crush Saga", "Run a household of virtual people => The Sims | Sims", "Steal cars in Los Santos => Grand Theft Auto | GTA | Grand Theft Auto V | GTA V | GTA 5", "Arthur Morgan, outlaw (series) => Red Dead Redemption | Red Dead | Red Dead Redemption 2",
            "Finish him! => Mortal Kombat", "Ryu, Ken and Chun-Li's series => Street Fighter", "Zombies and the Umbrella Corporation => Resident Evil", "Move to an island, owe Tom Nook => Animal Crossing", "Drop banana peels to win the Nintendo race => Mario Kart", "Two paddles and a ball, 1972 => Pong", "Shoot rows of descending aliens, 1978 => Space Invaders", "Get an amphibian across the road => Frogger",
            "Cloud Strife vs. Sephiroth => Final Fantasy | Final Fantasy VII | FF7", "Geralt of Rivia => The Witcher | Witcher", "Dragonborn in Tamriel => Skyrim | The Elder Scrolls", "Vault Boy, nuclear wasteland (series) => Fallout", "The cake is a lie => Portal", "Joel and Ellie => The Last of Us | Last of Us", "Orange marsupial who smashes crates => Crash Bandicoot | Crash", "Purple dragon hero => Spyro | Spyro the Dragon",
            "Cars playing soccer => Rocket League", "Solid Snake's series => Metal Gear | Metal Gear Solid", "Bounty hunter Samus Aran (series) => Metroid", "Inherit grandpa's farm in Pelican Town => Stardew Valley", "You have died of dysentery => The Oregon Trail", "Shoot demons on the moons of Mars, 1993 => Doom", "Plastic guitar with colored buttons => Guitar Hero",
        ],
    },
    {
        id: "emoji-movies", name: "Emoji Movies", prompt: "Which movie is this?", kind: "emoji",
        items: [
            "🦁👑 => The Lion King", "🚢🧊💔 => Titanic", "🕷️👨 => Spider-Man", "🦈🏊‍♀️😱 => Jaws", "👻🚫🔫 => Ghostbusters",
            "🐠🔍 => Finding Nemo", "🧙‍♂️💍🌋 => The Lord of the Rings | Lord of the Rings", "❄️👭⛄ => Frozen", "🦖🏝️🚙 => Jurassic Park | Jurassic World", "🏠🎈👴 => Up",
            "🐀👨‍🍳🥖 => Ratatouille", "🏠👦🎄😱 => Home Alone", "👽🚲🌕 => E.T. | E.T. the Extra-Terrestrial", "🦇👨🌃 => Batman | The Batman | The Dark Knight", "👠🌪️🐕🦁 => The Wizard of Oz | Wizard of Oz",
            "🍫🏭🎫 => Charlie and the Chocolate Factory | Willy Wonka | Willy Wonka and the Chocolate Factory | Wonka", "🐼🥋 => Kung Fu Panda", "🤖🌱🚀 => WALL-E", "🏴‍☠️🚢💀🌊 => Pirates of the Caribbean", "🐝🎬 => Bee Movie",
            "🧸🤠🚀 => Toy Story", "👸🍎💤 => Snow White", "🐘👂🎪 => Dumbo", "🏎️💨😡 => The Fast and the Furious | Fast and Furious | Fast & Furious", "🐒🌍👑 => Planet of the Apes",
            "🌹👸👹 => Beauty and the Beast", "🥊🥩🏃‍♂️ => Rocky", "🤡🎈🩸 => It", "🚗⚡⏰ => Back to the Future", "😈👠👗 => The Devil Wears Prada | Devil Wears Prada", "🐺💵📈 => The Wolf of Wall Street | Wolf of Wall Street",
            "👦🏻📖🐅🐻🌴 => The Jungle Book | Jungle Book", "🌊🧜‍♀️ => The Little Mermaid | Little Mermaid", "🎃👻💀🎄 => The Nightmare Before Christmas | Nightmare Before Christmas", "👩‍⚖️💖🎀 => Legally Blonde",
        ],
    },
    {
        id: "emoji-words", name: "Emoji Mashups", prompt: "Put the emojis together into one word or phrase", kind: "emoji",
        items: [
            "🌧️🏹 => Rainbow", "🧈🪰 => Butterfly", "🥞🎂 => Pancake", "☀️🌼 => Sunflower", "⭐🐟 => Starfish", "🔥🧑 => Fireman | Firefighter", "🦶⚽ => Football", "🐴👞 => Horseshoe",
            "❄️👨 => Snowman", "👂💍 => Earring", "🥵🐶 => Hot dog", "🌽🐶 => Corn dog", "🔑🪵 => Keyboard", "🐉🪰 => Dragonfly", "🧊📦 => Icebox | Ice box", "🌙💡 => Moonlight", "🦷🖌️ => Toothbrush",
            "🧸🤗 => Bear hug", "🧀🍔 => Cheeseburger", "🎬⭐ => Movie star", "🐝🏠 => Beehive", "🧠⛈️ => Brainstorm", "🍵🥄 => Teaspoon", "📖🪱 => Bookworm", "🍯🌙 => Honeymoon", "🐱🚶 => Catwalk",
            "👁️⚾ => Eyeball", "💧🍉 => Watermelon", "🥜🧈 => Peanut butter", "🕷️🕸️ => Spider web", "🏖️🏐 => Beach volleyball", "🌧️🧥 => Raincoat", "🌌🚢 => Spaceship", "✋👜 => Handbag",
            "🔥🏠 => Firehouse | House fire", "🌊🐎 => Seahorse", "🐶🏠 => Doghouse", "👶🚿 => Baby shower", "🎂🎉 => Birthday party", "🐺🌕👨 => Werewolf",
        ],
    },
    {
        id: "word-scramble", name: "Word Scramble", prompt: "Unscramble this everyday word", kind: "scramble",
        items: [
            "Blanket", "Pencil", "Window", "Garage", "Kitchen | Thicken", "Balloon", "Bicycle", "Hammer", "Mirror", "Jacket", "Pillow", "Rocket", "Candle | Lanced", "Doctor", "Guitar", "Pirate", "Monkey", "Summer", "Winter | Twiner", "School",
            "Bottle", "Button", "Camera", "Castle | Cleats", "Church", "Dragon", "Family", "Finger | Fringe", "Forest | Foster | Softer", "Island", "Jungle", "Ladder", "Magnet", "Puzzle", "Robot", "Shadow", "Basket", "Tunnel", "Wallet", "Zipper",
        ],
    },
    {
        id: "scrambled-countries", name: "Scrambled Countries", prompt: "Unscramble this country", kind: "scramble",
        items: [
            "France", "Germany", "Canada", "Mexico", "Brazil", "Italy", "Spain", "Japan", "China", "India", "Egypt", "Kenya", "Greece", "Turkey", "Sweden", "Norway", "Poland", "Russia", "Cuba", "Peru",
            "Chile", "Ireland", "Iceland", "Finland", "Denmark", "Portugal", "Belgium", "Austria", "Hungary", "Ukraine", "Vietnam", "Thailand", "Jamaica", "Morocco", "Nigeria", "Israel", "Panama", "Nepal",
        ],
    },
    {
        id: "bands-no-vowels", name: "Bands Without Vowels", prompt: "Which band, without vowels?", kind: "vowels",
        items: [
            "The Beatles", "Queen", "Coldplay", "Nirvana", "Metallica", "Green Day", "Maroon 5", "The Rolling Stones", "Pink Floyd", "Led Zeppelin", "Fleetwood Mac", "Linkin Park", "Foo Fighters", "Pearl Jam", "Radiohead",
            "Backstreet Boys", "Spice Girls", "Destiny's Child", "One Direction", "Jonas Brothers", "Imagine Dragons", "Bon Jovi", "Aerosmith", "Guns N' Roses", "Red Hot Chili Peppers", "The Beach Boys", "Eagles | The Eagles",
            "Journey", "Paramore", "Fall Out Boy", "Blackpink", "Daft Punk", "Gorillaz", "Arctic Monkeys", "The Police", "Black Sabbath", "The Jackson 5", "Panic! at the Disco", "Earth, Wind & Fire", "No Doubt",
        ],
    },
    {
        id: "food-no-vowels", name: "Food Without Vowels", prompt: "Which food, without vowels?", kind: "vowels",
        items: [
            "Spaghetti", "Cheeseburger", "Mashed potatoes", "Apple pie", "French fries", "Chicken nuggets", "Scrambled eggs", "Peanut butter", "Ice cream", "Grilled cheese", "Fried rice", "Garlic bread", "Caesar salad", "Tomato soup",
            "Banana split", "Maple syrup", "Hot chocolate", "Macaroni and cheese | Mac and cheese", "Pepperoni pizza", "Onion rings", "Chocolate chip cookie", "Blueberry muffin", "Fish and chips", "Baked beans", "Cinnamon roll",
            "Strawberry jam", "Orange juice", "Turkey sandwich", "Pumpkin pie", "Lasagna", "Burrito", "Meatballs", "Popcorn", "Coleslaw", "Oatmeal", "Guacamole",
        ],
    },
    {
        id: "whats-the-link", name: "What's the Link?", prompt: "What are these?", kind: "link",
        items: [
            "Mercury, Venus, Mars => Planets", "Rook, Bishop, Knight => Chess pieces | Chess", "Penne, Fusilli, Rigatoni => Pasta | Pasta shapes", "Cheddar, Brie, Gouda => Cheese", "Inky, Blinky, Clyde => Pac-Man ghosts | Ghosts | Pac-Man",
            "Leo, Virgo, Aries => Zodiac signs | Star signs | Zodiac | Horoscopes", "Helvetica, Arial, Comic Sans => Fonts | Typefaces", "Waltz, Tango, Salsa => Dances | Dancing", "Cumulus, Stratus, Cirrus => Clouds", "Ruby, Emerald, Sapphire => Gemstones | Gems | Jewels",
            "Dasher, Comet, Vixen => Reindeer | Santa's reindeer", "Sneezy, Grumpy, Doc => Dwarfs | Seven dwarfs | The seven dwarfs", "Oak, Maple, Birch => Trees | Wood", "Femur, Tibia, Rib => Bones", "Dollar, Euro, Yen => Currencies | Money | Currency",
            "Butterfly, Backstroke, Freestyle => Swimming strokes | Swimming | Strokes", "Gryffindor, Slytherin, Hufflepuff => Hogwarts houses | Harry Potter houses | Houses", "Erie, Huron, Superior => Great Lakes | Lakes", "Solitaire, Poker, Hearts => Card games | Cards",
            "Espresso, Latte, Mocha => Coffee | Coffees | Coffee drinks", "Thor, Hulk, Hawkeye => Avengers | The Avengers | Superheroes", "Triangle, Square, Hexagon => Shapes", "Python, Java, Ruby => Programming languages | Coding languages", "Cobra, Viper, Rattler => Snakes",
            "Mallet, Chisel, Wrench => Tools", "Karate, Judo, Taekwondo => Martial arts", "Bob, Pixie, Mullet => Haircuts | Hairstyles", "Sahara, Gobi, Mojave => Deserts", "Nile, Amazon, Danube => Rivers", "Leonardo, Donatello, Raphael => Ninja Turtles | Teenage Mutant Ninja Turtles | Turtles",
            "Cabernet, Merlot, Pinot noir => Wines | Red wine | Grapes", "Boardwalk, Park Place, Marvin Gardens => Monopoly properties | Monopoly", "Lust, Greed, Envy => Deadly sins | Seven deadly sins | Sins", "Noun, Verb, Adjective => Parts of speech | Words | Word types", "Pacific, Atlantic, Arctic => Oceans",
            "Everest, K2, Kilimanjaro => Mountains", "Chandler, Monica, Joey => Friends characters | Friends", "Hydrogen, Helium, Oxygen => Elements | Gases", "Vanilla, Pistachio, Rocky road => Ice cream flavors | Ice cream", "Fedora, Beret, Beanie => Hats",
        ],
    },
    {
        id: "quick-math", name: "Quick Math", prompt: "Work it out", kind: "number",
        items: [
            "7 × 8 => 56", "9 × 6 => 54", "12 × 4 => 48", "15 + 27 => 42", "100 − 37 => 63", "81 ÷ 9 => 9", "Half of 90 => 45", "Double 38 => 76", "10% of 250 => 25", "50% of 64 => 32", "9 × 9 => 81", "6 × 7 => 42",
            "144 ÷ 12 => 12", "25 × 4 => 100", "33 + 48 => 81", "72 − 15 => 57", "8 × 8 => 64", "5 × 13 => 65", "Square root of 49 => 7", "3 × 3 × 3 => 27", "20% of 50 => 10", "A quarter of 80 => 20", "11 × 8 => 88", "56 ÷ 7 => 8",
            "90 − 52 => 38", "19 + 19 => 38", "14 × 5 => 70", "A third of 99 => 33", "2 × 2 × 2 × 2 => 16", "60 ÷ 4 => 15", "17 + 18 + 5 => 40", "75% of 100 => 75", "7 × 12 => 84", "Square root of 121 => 11", "6 × 15 => 90", "50 − 27 => 23",
        ],
    },
    {
        id: "how-many", name: "How Many?", prompt: "Answer with a number", kind: "number",
        items: [
            "Sides on a hexagon => 6", "Legs on a spider => 8", "Days in a leap year => 366", "Cards in a standard deck, no jokers => 52", "States in the U.S. => 50", "Stripes on the U.S. flag => 13", "Players on the field for one soccer team => 11", "Players on the court for one basketball team => 5",
            "Holes in a full round of golf => 18", "Letters in the English alphabet => 26", "Minutes in two hours => 120", "Hours in two days => 48", "Items in a dozen => 12", "Items in a baker's dozen => 13", "Keys on a piano => 88", "Strings on a standard guitar => 6", "Strings on a violin => 4",
            "Bones in the adult human body => 206", "Degrees in a right angle => 90", "Degrees in a full circle => 360", "Planets in our solar system => 8", "Colors in the rainbow => 7", "Continents on Earth => 7", "Rings on the Olympic flag => 5", "Squares on a chessboard => 64", "Pawns each player starts chess with => 8",
            "Inches in a foot => 12", "Feet in a yard => 3", "Ounces in a pound => 16", "Centimeters in a meter => 100", "Years in a century => 100", "Weeks in a year => 52", "Seasons in a year => 4", "Points for a touchdown, without the kick => 6", "Arms on an octopus => 8", "Hearts in an octopus => 3",
            "U.S. senators => 100", "Pins in bowling => 10", "Points for a perfect game of bowling => 300", "Zeros in one million => 6", "Cents in a quarter => 25",
        ],
    },
    {
        id: "riddles", name: "Riddles", prompt: "What am I?", kind: "clue",
        items: [
            "I have hands but can't clap => Clock | Watch", "I get wetter the more I dry => Towel", "I have keys but open no locks => Piano | Keyboard", "I have a neck but no head => Bottle", "I have teeth but can't bite => Comb | Zipper | Saw", "I have one eye but can't see => Needle", "I'm full of holes but still hold water => Sponge",
            "I go up but never come down => Age | Your age", "The more you take, the more you leave behind => Footsteps | Steps", "You have to break me before you can use me => Egg", "I follow you in the sun but vanish in the dark => Shadow", "I have cities but no houses, rivers but no water => Map", "I'm tall when I'm young and short when I'm old => Candle | Pencil",
            "Say my name and I'm gone => Silence", "I have legs but can't walk => Table | Chair", "I repeat everything you say => Echo", "I have a face, but no eyes, and two sides. Flip me to decide => Coin", "I travel the world but stay in one corner => Stamp | Postage stamp", "I have four wheels and flies => Garbage truck", "I run but never walk, and I have a mouth but never talk => River",
            "I have a thumb and four fingers but I'm not alive => Glove", "I have many leaves but I'm not a tree => Book", "I go through towns and hills but never move => Road", "Feed me and I live, give me a drink and I die => Fire", "You throw me out to use me and take me in when you're done => Anchor", "I have a head and a foot but no body, and you lie on me every night => Bed",
            "I have bark but no bite => Tree", "I belong to you, but others use me more => Name | Your name", "You can catch me but not throw me => Cold | A cold", "I shrink every time I take a bath => Soap", "I'm black when you buy me, red when you use me, gray when you throw me out => Charcoal | Coal", "I have ears but can't hear, and I grow in a field => Corn",
            "I go up and down but never move => Stairs | Staircase | Temperature", "The more of me there is, the less you see => Darkness | Fog", "I have a tail and a head but no body => Coin", "I'm easy to get into but hard to get out of => Trouble", "I show you yourself, but backwards => Mirror", "I open wide on a rainy day => Umbrella",
        ],
    },
    {
        id: "rhyme-time", name: "Rhyme Time", prompt: "Both words of the answer rhyme", kind: "clue",
        items: [
            "Overweight pet that meows => Fat cat", "Unhappy father => Sad dad", "Counterfeit dessert => Fake cake", "Rabbit that tells jokes => Funny bunny", "Hog in a hairpiece => Pig wig | Big wig", "Large hog => Big pig", "Angry father => Mad dad", "A jet's part of the highway => Plane lane", "Damp dog or cat => Wet pet",
            "Home for a tiny squeaking animal => Mouse house", "Reading corner => Book nook", "Chilly swimming spot => Cool pool", "Ill hen's baby => Sick chick", "Steak robber => Beef thief", "Seafood platter => Fish dish", "Purr-fect headwear => Cat hat", "Insect embrace => Bug hug", "Bear with no fur => Bare bear",
            "Pleasant rodents => Nice mice", "Fresh morning moisture on the grass => New dew", "Lengthy tune => Long song", "Evening brawl => Night fight", "Timepiece kept in your footwear => Sock clock", "Loud group of people => Loud crowd", "Seat for a grizzly => Bear chair", "Tiny sphere => Small ball",
            "Frog's street => Toad road", "Sheep's traffic trouble => Lamb jam", "Boat journey => Ship trip", "Finest bird home => Best nest", "Speedy twig => Quick stick", "A mallard's good fortune => Duck luck", "Crimson place to sleep => Red bed", "Scarlet noggin => Red head", "Goose on the run => Loose goose",
            "Light-colored ocean mammal => Pale whale", "Chocolate-colored circus joker => Brown clown", "Employer's dental string => Boss floss", "Primary ache => Main pain", "Rug for a flying mammal => Bat mat",
        ],
    },
    {
        id: "abbreviations", name: "Abbreviations", prompt: "What do the letters stand for?", kind: "clue",
        items: [
            "ASAP => As soon as possible", "DIY => Do it yourself", "FAQ => Frequently asked questions", "LOL => Laughing out loud | Laugh out loud", "BRB => Be right back", "FYI => For your information", "RSVP, in English => Please reply | Please respond | Respond please | Repondez s'il vous plait", "ATM => Automated teller machine | Automatic teller machine",
            "GPS => Global Positioning System", "FBI => Federal Bureau of Investigation", "CIA => Central Intelligence Agency", "NASA => National Aeronautics and Space Administration", "BLT => Bacon lettuce and tomato | Bacon lettuce tomato", "PB&J => Peanut butter and jelly", "BYOB => Bring your own bottle | Bring your own beer | Bring your own booze", "TBA => To be announced",
            "IDK => I don't know", "TMI => Too much information", "FOMO => Fear of missing out", "YOLO => You only live once", "GOAT => Greatest of all time", "BFF => Best friends forever | Best friend forever", "TGIF => Thank God it's Friday | Thank goodness it's Friday", "AKA => Also known as", "ETA => Estimated time of arrival", "MVP => Most valuable player",
            "NBA => National Basketball Association", "NFL => National Football League", "UFO => Unidentified flying object", "CEO => Chief executive officer", "VIP => Very important person", "DNA => Deoxyribonucleic acid", "USB => Universal Serial Bus", "PDF => Portable Document Format", "AI => Artificial intelligence", "SUV => Sport utility vehicle | Sports utility vehicle",
            "RIP => Rest in peace", "PS, in a letter => Postscript", "HOA => Homeowners association", "DM, online => Direct message", "TBT => Throwback Thursday", "SMH => Shaking my head | Shake my head",
        ],
    },
    {
        id: "translate-it", name: "Say It in English", prompt: "Translate this into English", kind: "clue",
        items: [
            "Gracias (Spanish) => Thank you | Thanks", "Bonjour (French) => Hello | Good day | Good morning", "Gato (Spanish) => Cat", "Perro (Spanish) => Dog", "Agua (Spanish) => Water", "Casa (Spanish) => House | Home", "Rojo (Spanish) => Red", "Leche (Spanish) => Milk", "Adiós (Spanish) => Goodbye | Bye", "Amigo (Spanish) => Friend",
            "Merci (French) => Thank you | Thanks", "Fromage (French) => Cheese", "Rouge (French) => Red", "Je t'aime (French) => I love you", "Au revoir (French) => Goodbye | Bye", "Oui (French) => Yes", "Chien (French) => Dog", "Pomme (French) => Apple", "Danke (German) => Thank you | Thanks", "Guten Tag (German) => Good day | Hello",
            "Gesundheit (German) => Health | Bless you", "Nein (German) => No", "Wasser (German) => Water", "Hund (German) => Dog", "Brot (German) => Bread", "Ciao (Italian) => Hello | Goodbye | Bye | Hi", "Grazie (Italian) => Thank you | Thanks", "Bella (Italian) => Beautiful | Pretty", "Prego (Italian) => You're welcome",
            "Arigatō (Japanese) => Thank you | Thanks", "Konnichiwa (Japanese) => Hello | Good afternoon | Hi", "Neko (Japanese) => Cat", "Obrigado (Portuguese) => Thank you | Thanks", "Nyet (Russian) => No", "Shalom (Hebrew) => Peace | Hello", "Libro (Spanish) => Book", "Feliz Navidad (Spanish) => Merry Christmas",
            "Cumpleaños (Spanish) => Birthday", "Playa (Spanish) => Beach", "Queso (Spanish) => Cheese", "Buenas noches (Spanish) => Good night",
        ],
    },
    {
        id: "car-brands", name: "Car Brands", prompt: "Who makes this car?", kind: "clue",
        items: [
            "Mustang => Ford", "Civic => Honda", "Corolla => Toyota", "Camaro => Chevrolet | Chevy", "Wrangler => Jeep", "Beetle => Volkswagen | VW", "911 => Porsche", "Altima => Nissan", "Model 3 => Tesla", "Impreza => Subaru", "Miata => Mazda", "Elantra => Hyundai", "Escalade => Cadillac", "Charger => Dodge", "Countach => Lamborghini",
            "Enzo => Ferrari", "Phantom => Rolls-Royce", "Continental GT => Bentley", "DB5, James Bond's car => Aston Martin", "Veyron => Bugatti", "Panda and 500 => Fiat", "S-Class => Mercedes-Benz | Mercedes", "Quattro => Audi", "3 Series => BMW", "XC90 => Volvo", "F-Type => Jaguar", "Defender => Land Rover", "Soul => Kia",
            "Outlander => Mitsubishi", "Town Car => Lincoln", "Enclave => Buick", "Yukon => GMC", "Swift => Suzuki", "Clio => Renault", "Octavia => Skoda", "P1 => McLaren", "Integra => Acura", "RX 350 => Lexus", "Firebird => Pontiac", "PT Cruiser => Chrysler", "H2, based on an army truck => Hummer", "R1T electric pickup => Rivian",
        ],
    },
    {
        id: "mythology", name: "Myths & Legends", prompt: "Name the god, hero or creature", kind: "clue",
        items: [
            "Greek king of the gods => Zeus", "Greek god of the sea => Poseidon", "Greek god of the underworld => Hades", "Greek goddess of love => Aphrodite", "Greek goddess of wisdom => Athena", "Greek messenger with winged sandals => Hermes", "Snakes for hair, turns you to stone => Medusa", "Winged horse => Pegasus", "Half man, half bull in a maze => Minotaur",
            "Half human, half horse => Centaur", "One-eyed giant => Cyclops", "Strongman with twelve labors => Hercules | Heracles", "His heel was his weak spot => Achilles", "He flew too close to the sun => Icarus", "She opened the box => Pandora", "Holds up the sky => Atlas", "Everything he touched turned to gold => Midas | King Midas", "Three-headed dog => Cerberus",
            "Norse god of thunder => Thor", "One-eyed Norse father of the gods => Odin", "Norse trickster god => Loki", "Egyptian god with a jackal's head => Anubis", "Egyptian sun god => Ra | Re", "Roman god of war => Mars", "Roman god of the sea => Neptune", "Roman god of love, with a bow => Cupid", "Roman queen of the gods => Juno", "King with a Round Table => King Arthur | Arthur",
            "Arthur's wizard => Merlin", "Arthur's sword => Excalibur", "He stole from the rich => Robin Hood", "Bird reborn from ashes => Phoenix", "Horse with one horn => Unicorn", "Hairy giant of American forests => Bigfoot | Sasquatch", "Scottish lake monster => Loch Ness Monster | Nessie", "Snowman of the Himalayas => Yeti | Abominable Snowman",
            "Giant sea monster with tentacles => Kraken", "Singers who lure sailors => Sirens", "Little Irish man with a pot of gold => Leprechaun", "Lion body, human head, asks riddles => Sphinx", "Giant lumberjack with a blue ox => Paul Bunyan", "Lost city under the sea => Atlantis",
        ],
    },
    {
        id: "human-body", name: "The Human Body", prompt: "Name the body part", kind: "clue",
        items: [
            "Pumps your blood => Heart", "You think with it => Brain", "You breathe with this pair => Lungs", "Largest organ, covers all of you => Skin", "Joint in the middle of the leg => Knee", "Joint in the middle of the arm => Elbow", "Digests your food with acid => Stomach", "Pair that filters blood and makes urine => Kidneys", "Alcohol damages this organ => Liver",
            "Holds your urine => Bladder", "Colored part of the eye => Iris", "Black dot in the eye => Pupil", "Thigh bone => Femur", "Upper arm bone => Humerus", "Protects your brain => Skull | Cranium", "Cage around the lungs => Ribs | Rib cage", "Collarbone, officially => Clavicle", "Kneecap, officially => Patella", "Shoulder blade, officially => Scapula",
            "Shortest finger => Pinky | Little finger", "You taste with it => Tongue", "Your voice box => Larynx", "Windpipe, officially => Trachea", "Makes insulin => Pancreas", "Small organ, often taken out after pain on the lower right => Appendix", "Muscle at the front of the upper arm => Biceps | Bicep", "Muscle at the back of the upper arm => Triceps | Tricep",
            "Large muscle at the front of the thigh => Quadriceps | Quads", "Tendon at the back of the heel => Achilles tendon | Achilles", "Muscle that causes hiccups => Diaphragm", "Your backbone => Spine | Vertebral column", "Belly button, officially => Navel | Umbilicus", "Hair above the eye => Eyebrow", "It vibrates when you hear => Eardrum",
            "Connects the hand to the arm => Wrist", "Connects the foot to the leg => Ankle", "Hard white coating of teeth => Enamel", "Muscles you sit on => Glutes | Gluteus maximus | Buttocks | Butt", "Jawbone, officially => Mandible", "Carry blood away from the heart => Arteries | Artery", "Carry blood back to the heart => Veins | Vein",
        ],
    },
    {
        id: "nursery-rhymes", name: "Nursery Rhymes", prompt: "Complete the rhyme", kind: "blank",
        items: [
            "Mary had a little ____ => lamb", "Twinkle, twinkle, little ____ => star", "Humpty Dumpty sat on a ____ => wall", "Jack and Jill went up the ____ => hill", "Hickory dickory dock, the ____ ran up the clock => mouse", "Baa, baa, black ____ => sheep", "Three blind ____ => mice", "Row, row, row your ____ => boat", "London Bridge is falling ____ => down",
            "Old MacDonald had a ____ => farm", "Little Miss Muffet sat on a ____ => tuffet", "Along came a ____ and sat down beside her => spider", "Hey diddle diddle, the cat and the ____ => fiddle", "The cow jumped over the ____ => moon", "The dish ran away with the ____ => spoon", "Little Bo-Peep has lost her ____ => sheep", "Jack be nimble, Jack be ____ => quick",
            "Jack jumped over the ____ => candlestick | candle stick", "Itsy bitsy spider climbed up the water ____ => spout", "Rain, rain, go ____ => away", "Pop goes the ____ => weasel", "Rock-a-bye baby, on the ____ => treetop | tree top", "There was an old woman who lived in a ____ => shoe", "Peter Piper picked a peck of pickled ____ => peppers", "Pat-a-cake, pat-a-cake, ____'s man => baker",
            "Ring around the ____ => rosie | rosy | roses", "A pocket full of ____ => posies", "This little piggy went to ____ => market", "The wheels on the ____ go round and round => bus", "If you're happy and you know it, clap your ____ => hands", "Head, shoulders, knees and ____ => toes", "Five little ____ jumping on the bed => monkeys", "Little Jack Horner sat in a ____ => corner",
            "He stuck in his thumb and pulled out a ____ => plum", "Old Mother Hubbard went to the ____ => cupboard", "Sing a song of ____ => sixpence", "Four and twenty blackbirds baked in a ____ => pie", "Georgie Porgie, pudding and ____ => pie", "Do you know the ____ man? => muffin", "Hot cross ____ => buns", "All the king's ____ and all the king's men => horses", "Yankee Doodle stuck a ____ in his cap => feather",
        ],
    },
    {
        id: "anime", name: "Anime", prompt: "Name the anime or character", kind: "clue",
        items: [
            "Ninja with a fox spirit inside => Naruto | Naruto Uzumaki", "Goku's series => Dragon Ball | Dragon Ball Z", "Saiyan prince, Goku's rival => Vegeta", "Straw Hat pirates look for treasure => One Piece", "Pirate made of rubber => Luffy | Monkey D. Luffy", "Kill people by writing their name in a notebook => Death Note", "Giants eat people behind the walls => Attack on Titan",
            "Tanjiro fights to save his sister => Demon Slayer", "Tanjiro's demon sister => Nezuko", "Ash Ketchum's electric partner => Pikachu", "School for heroes, with Deku => My Hero Academia", "Schoolgirl in a sailor suit who protects the moon => Sailor Moon", "Bald hero who wins with a single hit => One Punch Man | Saitama", "Yuji swallows a cursed finger => Jujutsu Kaisen",
            "Brothers Edward and Alphonse do alchemy => Fullmetal Alchemist", "Bounty hunters in space, with Spike => Cowboy Bebop", "Ichigo and the Soul Reapers => Bleach", "Gon looks for his father => Hunter x Hunter", "Card duels: it's time to d-d-d-duel => Yu-Gi-Oh", "Girl works in a bathhouse for spirits (movie) => Spirited Away", "Big furry forest spirit with an umbrella => Totoro | My Neighbor Totoro",
            "Young witch with a black cat delivers packages => Kiki's Delivery Service | Kiki", "A walking house belongs to a wizard (movie) => Howl's Moving Castle", "Goldfish girl who wants to be human => Ponyo", "Two teens swap bodies (movie) => Your Name", "Motorcycle gangs in Neo-Tokyo, 1988 => Akira", "Teenagers pilot giant robots against Angels => Neon Genesis Evangelion | Evangelion",
            "Volleyball, with Hinata => Haikyuu", "Family with a spy, an assassin and a telepath => Spy x Family", "Boy with a chainsaw for a head => Chainsaw Man", "Half-ghoul Ken Kaneki => Tokyo Ghoul", "Trapped in an online game => Sword Art Online", "Half demon with dog ears and a big sword => Inuyasha", "Silver-haired ninja teacher with a mask => Kakashi | Kakashi Hatake",
            "Digital monsters => Digimon", "Racing driver of the Mach 5 => Speed Racer", "Robot boy with rocket feet => Astro Boy", "Blue robot cat from the future => Doraemon", "Elf mage after the hero's journey ended => Frieren",
        ],
    },
    {
        id: "musicals", name: "Broadway Musicals", prompt: "Name the musical", kind: "clue",
        items: [
            "Founding father who raps => Hamilton", "The green witch's side of the story => Wicked", "Masked man under the opera house => The Phantom of the Opera | Phantom of the Opera", "Felines sing Memory => Cats", "Orphan with red curly hair => Annie", "Danny, Sandy and the Pink Ladies => Grease", "Jean Valjean steals bread => Les Misérables | Les Mis", "ABBA songs on a Greek island => Mamma Mia",
            "Murder, jazz and Roxie Hart => Chicago", "Two missionaries in Uganda => The Book of Mormon | Book of Mormon", "Sharks versus Jets => West Side Story", "Von Trapp family singers => The Sound of Music | Sound of Music", "Man-eating plant => Little Shop of Horrors", "Big dance on a Baltimore TV show => Hairspray", "525,600 minutes => Rent", "If I were a rich man => Fiddler on the Roof",
            "The barber who kills his customers => Sweeney Todd", "Eliza Doolittle learns to speak properly => My Fair Lady", "Lonely teenager with a cast on his arm => Dear Evan Hansen", "Drag queen's boots save a shoe factory => Kinky Boots", "Ghost with the most => Beetlejuice", "Dancers audition in a line => A Chorus Line | Chorus Line", "Berlin nightclub in the 1930s => Cabaret", "Trip to Hades with Orpheus => Hadestown",
            "Henry VIII's wives => Six", "Magical nanny => Mary Poppins", "Telekinetic girl with an awful principal, Trunchbull => Matilda", "Simba on stage => The Lion King | Lion King", "Dreamy coat of many colors => Joseph and the Amazing Technicolor Dreamcoat | Joseph", "Orphan asks for more => Oliver!", "Four Seasons and Frankie Valli => Jersey Boys", "High school with Regina George => Mean Girls",
            "Monty Python looks for the Grail => Spamalot", "Rock star Jesus => Jesus Christ Superstar", "Gamblers Sky Masterson and Nathan Detroit => Guys and Dolls", "Time Warp => The Rocky Horror Show | Rocky Horror Show | Rocky Horror Picture Show | Rocky Horror", "Surrey with the Fringe on Top => Oklahoma!", "Vietnam War love story => Miss Saigon", "Washington Heights bodega => In the Heights",
            "Con man sells trombones => The Music Man | Music Man", "Two men try to make a flop on purpose => The Producers | Producers", "Peace, love and long locks => Hair",
        ],
    },
    {
        id: "scary-movies", name: "Scary Movies", prompt: "Name the movie or the killer", kind: "clue",
        items: [
            "Hockey mask at Camp Crystal Lake => Friday the 13th | Jason | Jason Voorhees", "Killer with knives for fingers => Freddy Krueger | Freddy | A Nightmare on Elm Street | Nightmare on Elm Street", "Red-haired killer doll => Chucky | Child's Play", "Clown in the sewer => Pennywise | It", "Here's Johnny! => The Shining | Shining", "Shower scene at the Bates Motel => Psycho", "Ghostface calls on the phone => Scream",
            "Girl's head spins around => The Exorcist | Exorcist", "Do you want to play a game? => Saw | Jigsaw", "Seven days after you watch the tape => The Ring | Ring", "Michael Myers comes home => Halloween", "Leatherface => The Texas Chain Saw Massacre | Texas Chainsaw Massacre | Texas Chainsaw", "Make a sound and you die => A Quiet Place | Quiet Place", "Ed and Lorraine Warren, ghost hunters => The Conjuring | Conjuring",
            "Haunted doll with braids => Annabelle", "Cannibal who likes fava beans => Hannibal Lecter | Hannibal | The Silence of the Lambs | Silence of the Lambs", "Bucket of blood at the prom => Carrie", "They're here, says a girl by the TV => Poltergeist", "Teens lost in the woods with a camera => The Blair Witch Project | Blair Witch Project | Blair Witch", "Dancing robot doll => M3GAN | Megan",
            "Family in red with scissors => Us", "The Sunken Place => Get Out", "Swedish summer festival => Midsommar", "Wear a blindfold or die => Bird Box", "Bedroom cameras film a demon at night => Paranormal Activity", "In space no one can hear you scream => Alien", "He's a killer shark => Jaws", "Transylvanian vampire count => Dracula", "Stitched together by a doctor => Frankenstein",
            "Wrapped in bandages => The Mummy | Mummy", "Devil child named Damien => The Omen | Omen", "Say his name in the mirror five times => Candyman", "Pins in his head => Hellraiser | Pinhead", "Smiling people, then you die => Smile", "Death comes for those who escaped the plane => Final Destination", "Ghost with a croaking voice, Japanese house => The Grudge | Grudge",
            "St. Bernard with rabies => Cujo", "Attacked by flocks, Hitchcock => The Birds | Birds", "Nun demon, Valak => The Nun | Nun", "Murders at a video game pizza place => Five Nights at Freddy's | FNAF", "Clown named Art => Terrifier",
        ],
    },
    {
        id: "science-class", name: "Science Class", prompt: "What is it?", kind: "clue",
        items: [
            "Force that pulls you down => Gravity", "Plants make food from light => Photosynthesis", "Center of an atom => Nucleus", "Particle with a negative charge => Electron", "Particle with a positive charge => Proton", "Particle with no charge => Neutron", "Powerhouse of the cell => Mitochondria | Mitochondrion", "Water turning into vapor => Evaporation", "Vapor turning into water => Condensation",
            "Solid, liquid and ____ => Gas", "Scientist hit by an apple => Isaac Newton | Newton", "E = mc² => Albert Einstein | Einstein | Relativity", "Animal that eats only plants => Herbivore", "Animal that eats only meat => Carnivore", "Animal that eats both => Omnivore", "Gas we breathe out => Carbon dioxide | CO2", "Gas we need to breathe => Oxygen", "Study of living things => Biology", "Study of weather => Meteorology",
            "Study of rocks => Geology", "Study of space and stars => Astronomy", "Study of fossils => Paleontology", "Molten rock underground => Magma", "Molten rock above ground => Lava", "Caterpillar becomes a butterfly => Metamorphosis", "Hot, melted center of the Earth => Core", "Scale that measures acids => pH | pH scale", "Red, yellow and blue ____ colors => Primary",
            "Tool to see tiny things => Microscope", "Tool to see faraway stars => Telescope", "Tool that measures temperature => Thermometer", "Tool that measures earthquakes => Seismograph | Seismometer", "Darwin's theory => Evolution | Natural selection", "An educated guess to test => Hypothesis", "Green stuff in leaves => Chlorophyll", "Unit of electric resistance => Ohm", "Unit of force => Newton",
            "Moon blocks the sun => Solar eclipse | Eclipse", "Animals without a backbone => Invertebrates", "Animals that feed their young milk => Mammals", "Line around the Earth's middle => Equator", "Force that slows sliding things => Friction", "Sleeping through winter => Hibernation",
        ],
    },
];
