// Text categories. The player sees a clue (often with a blank) and types the answer.
//
// One line per question:   "Clue => Answer | other accepted answer | ..."

export type TextCategory = {
    id: string;
    name: string;
    prompt: string;
    kind: "blank" | "clue";     // "blank" = fill in the ____ ,  "clue" = answer the clue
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
            "Built Ford Tough => Ford", "Let's Go Places => Toyota",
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
            "Lauryn Hill - The Miseducation of ____ Hill => Lauryn", "Alanis Morissette - Jagged Little ____ => Pill", "Radiohead - OK ____ => Computer", "Oasis - (What's the Story) Morning ____? => Glory", "Metallica - Master of ____ => Puppets", "Red Hot Chili Peppers - Blood Sugar ____ Magik => Sex",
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
];
