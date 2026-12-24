// Picture categories. The player sees a photo and types what it is.
//
// One line per question:   "Answer | other accepted answer | ... @ Wikipedia page"
//   - the first answer is the one shown on screen when the question is over
//   - "@ page" is only needed when the Wikipedia page has a different name than the answer
//
// After adding lines, run `npm run images` to download the new photos.

export type PictureCategory = {
    id: string;
    name: string;
    prompt: string;
    lastNameCounts: boolean;    // true = "Hanks" is accepted for "Tom Hanks"
    items: string[];
};

export const pictureCategories: PictureCategory[] = [
    {
        id: "wild-animals", name: "Wild Animals", prompt: "Name this animal", lastNameCounts: false,
        items: [
            "Lion", "Tiger", "Giraffe", "Elephant @ African bush elephant", "Hippo | Hippopotamus @ Hippopotamus",
            "Rhino | Rhinoceros @ White rhinoceros", "Zebra", "Cheetah", "Gorilla", "Koala", "Kangaroo @ Red kangaroo",
            "Panda | Giant panda @ Giant panda", "Polar bear", "Sloth", "Raccoon", "Skunk @ Striped skunk", "Moose",
            "Camel @ Dromedary", "Hyena @ Spotted hyena", "Meerkat", "Hedgehog", "Porcupine", "Platypus", "Otter @ Sea otter",
            "Beaver @ North American beaver", "Wolf", "Red panda", "Orangutan", "Chimpanzee | Chimp", "Armadillo @ Nine-banded armadillo",
            "Anteater @ Giant anteater", "Warthog @ Common warthog", "Lemur @ Ring-tailed lemur", "Tasmanian devil",
            "Bison | Buffalo @ American bison", "Llama", "Jaguar",
        ],
    },
    {
        id: "birds", name: "Birds", prompt: "Name this bird", lastNameCounts: false,
        items: [
            "Bald eagle | Eagle", "Flamingo @ American flamingo", "Penguin @ Emperor penguin", "Ostrich @ Common ostrich",
            "Peacock | Peafowl @ Indian peafowl", "Toucan @ Toco toucan", "Pelican @ Brown pelican", "Puffin @ Atlantic puffin",
            "Cardinal @ Northern cardinal", "Blue jay", "Robin @ American robin", "Crow @ American crow", "Swan @ Mute swan",
            "Turkey @ Wild turkey", "Chicken | Hen | Rooster", "Hummingbird @ Ruby-throated hummingbird", "Woodpecker @ Pileated woodpecker",
            "Snowy owl | Owl", "Barn owl | Owl", "Cockatoo @ Sulphur-crested cockatoo", "Macaw | Parrot @ Scarlet macaw",
            "Kingfisher @ Common kingfisher", "Seagull | Gull @ European herring gull", "Pigeon | Dove @ Rock dove",
            "Mallard | Duck", "Canada goose | Goose", "Emu", "Vulture @ Turkey vulture", "Roadrunner @ Greater roadrunner",
            "Kiwi @ Kiwi (bird)", "Heron @ Great blue heron", "Osprey", "Albatross @ Wandering albatross", "Budgie | Parakeet | Budgerigar @ Budgerigar",
            "Cassowary @ Southern cassowary",
        ],
    },
    {
        id: "dogs", name: "Dogs", prompt: "Name this breed", lastNameCounts: false,
        items: [
            "Golden Retriever", "Labrador | Labrador Retriever | Lab @ Labrador Retriever", "German Shepherd | Alsatian", "Poodle",
            "Bulldog | English Bulldog", "French Bulldog | Frenchie", "Beagle", "Pug", "Chihuahua @ Chihuahua (dog breed)",
            "Dachshund | Wiener dog | Sausage dog", "Dalmatian @ Dalmatian (dog)", "Siberian Husky | Husky", "Rottweiler",
            "Great Dane", "Boxer @ Boxer (dog breed)", "Shih Tzu", "Border Collie", "Rough Collie | Collie", "Corgi | Pembroke Welsh Corgi @ Pembroke Welsh Corgi",
            "Pomeranian @ Pomeranian dog", "Yorkshire Terrier | Yorkie", "Saint Bernard | St Bernard @ St. Bernard (dog breed)", "Greyhound",
            "Basset Hound", "Bloodhound", "Dobermann | Doberman | Doberman Pinscher", "Maltese @ Maltese dog", "Boston Terrier",
            "Chow Chow | Chow", "Shiba Inu | Shiba", "Akita @ Akita (dog breed)", "Samoyed @ Samoyed dog", "Bull Terrier", "Afghan Hound",
            "Jack Russell | Jack Russell Terrier @ Jack Russell Terrier", "Bernese Mountain Dog | Bernese", "Australian Shepherd | Aussie", "Newfoundland @ Newfoundland dog",
        ],
    },
    {
        id: "bugs", name: "Bugs", prompt: "Name this creepy-crawly", lastNameCounts: false,
        items: [
            "Ladybug | Ladybird @ Coccinella septempunctata", "Monarch butterfly | Butterfly | Monarch", "Honey bee | Bee @ Western honey bee",
            "Bumblebee | Bee", "Wasp | Yellowjacket @ Vespula germanica", "Ant @ Black garden ant", "Grasshopper", "Cricket @ Gryllus campestris",
            "Praying mantis | Mantis @ European mantis", "Dragonfly", "Housefly | Fly", "Mosquito @ Aedes aegypti", "Cockroach | Roach @ American cockroach",
            "Tarantula | Spider", "Black widow | Spider @ Latrodectus mactans", "Scorpion", "Centipede", "Millipede", "Caterpillar",
            "Moth @ Luna moth", "Stick insect | Walking stick @ Phasmatodea", "Flea", "Tick", "Bed bug @ Cimex lectularius", "Termite", "Earwig",
            "Cicada", "Stag beetle | Beetle @ Lucanus cervus", "Dung beetle | Beetle", "Woodlouse | Pill bug | Roly poly", "Snail @ Cornu aspersum",
            "Slug", "Earthworm | Worm", "Firefly | Lightning bug", "Locust @ Desert locust",
        ],
    },
    {
        id: "sea-life", name: "Under the Sea", prompt: "Name this sea creature", lastNameCounts: false,
        items: [
            "Great white shark | Shark | Great white", "Hammerhead shark | Hammerhead", "Whale shark", "Orca | Killer whale", "Humpback whale | Whale | Humpback",
            "Dolphin @ Bottlenose dolphin", "Octopus", "Squid", "Jellyfish", "Starfish | Sea star", "Seahorse", "Clownfish @ Amphiprioninae",
            "Lobster @ American lobster", "Crab", "Shrimp | Prawn", "Sea turtle | Turtle @ Green sea turtle", "Manta ray | Ray", "Stingray | Ray",
            "Swordfish", "Pufferfish | Blowfish @ Tetraodontidae", "Sea urchin | Urchin", "Walrus", "Seal @ Harbor seal", "Sea lion @ California sea lion",
            "Manatee | Sea cow", "Narwhal", "Beluga | Beluga whale @ Beluga whale", "Oyster", "Coral", "Sea anemone | Anemone",
            "Moray eel | Eel", "Hermit crab", "Horseshoe crab", "Nautilus", "Barracuda", "Sea cucumber",
        ],
    },
    {
        id: "flags", name: "Flags", prompt: "Which country's flag is this?", lastNameCounts: false,
        items: [
            "United States | USA | America | US @ Flag of the United States", "Canada @ Flag of Canada", "Mexico @ Flag of Mexico",
            "Brazil @ Flag of Brazil", "Argentina @ Flag of Argentina", "United Kingdom | UK | Great Britain | Britain @ Union Jack",
            "France @ Flag of France", "Germany @ Flag of Germany", "Italy @ Flag of Italy", "Spain @ Flag of Spain", "Portugal @ Flag of Portugal",
            "Ireland @ Flag of Ireland", "Sweden @ Flag of Sweden", "Norway @ Flag of Norway", "Denmark @ Flag of Denmark", "Finland @ Flag of Finland",
            "Switzerland @ Flag of Switzerland", "Greece @ Flag of Greece", "Turkey | Turkiye @ Flag of Turkey", "Ukraine @ Flag of Ukraine",
            "Russia @ Flag of Russia", "China @ Flag of China", "Japan @ Flag of Japan", "South Korea | Korea @ Flag of South Korea", "India @ Flag of India",
            "Pakistan @ Flag of Pakistan", "Australia @ Flag of Australia", "New Zealand @ Flag of New Zealand", "South Africa @ Flag of South Africa",
            "Jamaica @ Flag of Jamaica", "Cuba @ Flag of Cuba", "Israel @ Flag of Israel", "Saudi Arabia @ Flag of Saudi Arabia", "Egypt @ Flag of Egypt",
            "Nigeria @ Flag of Nigeria", "Kenya @ Flag of Kenya", "Vietnam @ Flag of Vietnam", "Philippines @ Flag of the Philippines", "Nepal @ Flag of Nepal",
            "Belgium @ Flag of Belgium", "Poland @ Flag of Poland", "Colombia @ Flag of Colombia", "Chile @ Flag of Chile", "Netherlands | Holland @ Flag of the Netherlands",
        ],
    },
    {
        id: "tourist-hotspots", name: "Tourist Hotspots", prompt: "Name this place", lastNameCounts: false,
        items: [
            "Eiffel Tower", "Statue of Liberty", "Big Ben", "Colosseum | Coliseum", "Leaning Tower of Pisa | Tower of Pisa", "Taj Mahal",
            "Great Wall of China | Great Wall", "Sydney Opera House", "Golden Gate Bridge", "Mount Rushmore", "Stonehenge", "Machu Picchu",
            "Great Pyramid of Giza | Pyramids | Pyramid | Pyramids of Giza", "Christ the Redeemer @ Christ the Redeemer (statue)", "Niagara Falls", "Grand Canyon",
            "Parthenon | Acropolis", "Petra", "Sagrada Familia @ Sagrada Família", "Arc de Triomphe", "Notre-Dame | Notre Dame @ Notre-Dame de Paris",
            "Louvre", "Tower Bridge", "Buckingham Palace", "Brandenburg Gate", "Empire State Building", "Space Needle", "White House",
            "Hollywood Sign", "Mount Fuji", "Burj Khalifa", "Angkor Wat", "Uluru | Ayers Rock", "Neuschwanstein Castle | Neuschwanstein",
            "Saint Basil's Cathedral | St Basils", "Trevi Fountain", "Gateway Arch | St Louis Arch", "Great Sphinx of Giza | Sphinx", "London Eye", "Old Faithful",
        ],
    },
    {
        id: "fruits-veggies", name: "Fruits & Veggies", prompt: "Name this fruit or vegetable", lastNameCounts: false,
        items: [
            "Apple", "Banana", "Orange @ Orange (fruit)", "Strawberry", "Pineapple", "Watermelon", "Mango", "Kiwi | Kiwifruit @ Kiwifruit", "Grapefruit",
            "Lemon", "Lime @ Lime (fruit)", "Cherry", "Peach", "Pear", "Pomegranate", "Coconut", "Avocado", "Papaya", "Dragon fruit | Pitaya @ Pitaya",
            "Blueberry", "Raspberry", "Carrot", "Broccoli", "Cauliflower", "Eggplant | Aubergine", "Artichoke", "Beetroot | Beet",
            "Brussels sprout | Sprouts", "Cabbage", "Celery", "Corn | Maize | Sweetcorn | Corn on the cob @ Corn on the cob", "Cucumber", "Garlic", "Onion", "Potato", "Pumpkin",
            "Radish", "Tomato", "Zucchini | Courgette", "Okra", "Leek", "Sweet potato | Yam", "Lychee", "Durian", "Fig",
        ],
    },
    {
        id: "international-foods", name: "International Foods", prompt: "Name this dish", lastNameCounts: false,
        items: [
            "Sushi", "Pizza", "Taco", "Burrito", "Paella", "Ramen", "Pho", "Croissant", "Lasagna | Lasagne", "Spaghetti | Pasta", "Ravioli",
            "Falafel", "Hummus", "Kebab | Shish kebab @ Shish kebab", "Samosa", "Naan", "Dim sum", "Spring roll | Egg roll", "Pad thai", "Kimchi", "Bibimbap",
            "Fish and chips", "Haggis", "Poutine", "Pretzel", "Bratwurst | Sausage", "Fondue", "Ceviche", "Empanada", "Tamale", "Guacamole", "Nachos",
            "Churro", "Tiramisu", "Baklava", "Gyros | Gyro", "Moussaka", "Couscous", "Goulash", "Pierogi", "Quiche", "Baguette", "Tempura",
        ],
    },
    {
        id: "musical-instruments", name: "Musical Instruments", prompt: "Name this instrument", lastNameCounts: false,
        items: [
            "Acoustic guitar | Guitar | Classical guitar @ Classical guitar", "Piano", "Violin | Fiddle", "Cello", "Harp", "Flute @ Western concert flute", "Clarinet", "Saxophone | Sax", "Trumpet", "Trombone",
            "Tuba", "French horn | Horn", "Drum kit | Drums | Drum set", "Xylophone", "Harmonica", "Accordion", "Bagpipes", "Ukulele",
            "Mandolin", "Sitar", "Tambourine", "Maracas | Maraca @ Maraca", "Triangle @ Triangle (musical instrument)", "Cymbals | Cymbal @ Cymbal", "Bongos | Bongo drums @ Bongo drum",
            "Oboe", "Bassoon", "Recorder @ Recorder (musical instrument)", "Didgeridoo", "Castanets", "Pan flute | Pan pipes", "Theremin", "Kazoo", "Pipe organ | Organ",
            "Electric guitar | Guitar @ Fender Stratocaster", "Double bass | Upright bass", "Gong", "Lute", "Steelpan | Steel drum", "Djembe",
        ],
    },
    {
        id: "presidents", name: "U.S. Presidents", prompt: "Name this president", lastNameCounts: true,
        items: [
            "George Washington", "John Adams", "Thomas Jefferson", "James Madison", "James Monroe", "Andrew Jackson", "Martin Van Buren | Van Buren",
            "James K. Polk | James Polk", "Abraham Lincoln | Abe Lincoln", "Andrew Johnson", "Ulysses S. Grant | Ulysses Grant", "Rutherford B. Hayes",
            "James A. Garfield", "Chester A. Arthur", "Grover Cleveland", "William McKinley", "Theodore Roosevelt | Teddy Roosevelt", "William Howard Taft",
            "Woodrow Wilson", "Warren G. Harding", "Calvin Coolidge", "Herbert Hoover", "Franklin D. Roosevelt | FDR | Franklin Roosevelt", "Harry S. Truman | Harry Truman",
            "Dwight D. Eisenhower | Ike | Dwight Eisenhower", "John F. Kennedy | JFK | John Kennedy", "Lyndon B. Johnson | LBJ | Lyndon Johnson", "Richard Nixon",
            "Gerald Ford", "Jimmy Carter", "Ronald Reagan", "George H. W. Bush | George Bush | George Bush Senior", "Bill Clinton", "George W. Bush | George Bush | Dubya", "Barack Obama",
            "Donald Trump", "Joe Biden",
        ],
    },
    {
        id: "a-listers", name: "A-Listers", prompt: "Name this star", lastNameCounts: true,
        items: [
            "Tom Hanks", "Leonardo DiCaprio | Leo DiCaprio", "Brad Pitt", "Angelina Jolie", "Tom Cruise", "Julia Roberts", "Meryl Streep", "Denzel Washington",
            "Will Smith", "Johnny Depp", "Scarlett Johansson | ScarJo", "Jennifer Lawrence | J Law", "Robert Downey Jr. | Robert Downey | Downey", "Chris Hemsworth", "Ryan Reynolds",
            "Ryan Gosling", "Emma Stone", "Margot Robbie", "Sandra Bullock", "George Clooney", "Matt Damon", "Ben Affleck", "Morgan Freeman", "Samuel L. Jackson | Samuel Jackson",
            "Keanu Reeves", "Dwayne Johnson | The Rock", "Nicole Kidman", "Anne Hathaway", "Natalie Portman", "Harrison Ford", "Arnold Schwarzenegger | Arnie",
            "Jim Carrey", "Adam Sandler", "Eddie Murphy", "Zendaya", "Timothée Chalamet", "Tom Holland", "Emma Watson", "Daniel Radcliffe", "Hugh Jackman", "Viola Davis", "Al Pacino",
            "Robert De Niro | De Niro", "Jack Nicholson",
        ],
    },
    {
        id: "music-stars", name: "Music Stars", prompt: "Name this musician", lastNameCounts: true,
        items: [
            "Taylor Swift", "Beyoncé", "Rihanna", "Lady Gaga | Gaga", "Adele", "Katy Perry", "Ariana Grande", "Justin Bieber", "Drake @ Drake (musician)", "Eminem | Marshall Mathers | Slim Shady",
            "Jay-Z", "Kanye West | Ye | Kanye", "Snoop Dogg | Snoop", "Bruno Mars", "Ed Sheeran", "Harry Styles", "Billie Eilish", "Elton John", "Paul McCartney", "John Lennon",
            "Mick Jagger", "Freddie Mercury", "David Bowie", "Elvis Presley | Elvis", "Michael Jackson", "Madonna", "Whitney Houston", "Mariah Carey", "Dolly Parton",
            "Johnny Cash", "Willie Nelson", "Bob Dylan", "Bruce Springsteen | The Boss", "Prince @ Prince (musician)", "Stevie Wonder", "Jimi Hendrix", "Kurt Cobain", "Bob Marley", "Shakira",
            "Miley Cyrus", "Britney Spears", "Cher", "Ozzy Osbourne", "Dua Lipa",
        ],
    },
    {
        id: "sports-stars", name: "Sports Stars", prompt: "Name this athlete", lastNameCounts: true,
        items: [
            "Michael Jordan", "LeBron James | LeBron", "Kobe Bryant | Kobe", "Shaquille O'Neal | Shaq", "Stephen Curry | Steph Curry", "Tom Brady", "Patrick Mahomes", "Peyton Manning",
            "Serena Williams | Serena", "Roger Federer", "Rafael Nadal | Rafa", "Novak Djokovic", "Tiger Woods | Tiger", "Usain Bolt", "Michael Phelps", "Simone Biles", "Lionel Messi",
            "Cristiano Ronaldo", "David Beckham", "Pelé", "Diego Maradona", "Muhammad Ali", "Mike Tyson", "Babe Ruth", "Derek Jeter", "Jackie Robinson",
            "Wayne Gretzky", "Lewis Hamilton", "Conor McGregor", "Magic Johnson", "Larry Bird", "Aaron Rodgers", "Travis Kelce", "Shohei Ohtani", "Caitlin Clark",
            "Tony Hawk", "Shaun White", "Billie Jean King", "Andre Agassi", "Kylian Mbappé",
        ],
    },
    {
        id: "tools-kitchenware", name: "Tools & Kitchenware", prompt: "Name this item", lastNameCounts: false,
        items: [
            "Hammer", "Screwdriver", "Wrench | Spanner", "Pliers @ Needle-nose pliers", "Saw | Hand saw | Handsaw @ Hand saw", "Axe", "Drill | Power drill", "Chainsaw", "Tape measure | Measuring tape",
            "Spirit level | Level", "Shovel | Spade", "Rake @ Rake (tool)", "Wheelbarrow", "Ladder", "Crowbar @ Crowbar (tool)", "Anvil", "Sledgehammer", "Pickaxe",
            "Whisk", "Ladle @ Ladle (spoon)", "Colander | Strainer", "Rolling pin", "Grater | Cheese grater", "Corkscrew", "Can opener | Tin opener", "Toaster",
            "Kettle", "Frying pan | Pan | Skillet", "Wok", "Tongs", "Chopsticks", "Cutting board | Chopping board", "Mortar and pestle | Pestle and mortar", "Peeler | Potato peeler",
            "Microwave | Microwave oven @ Microwave oven", "Pizza cutter", "Funnel", "Garlic press", "Lawn mower | Mower",
        ],
    },
    {
        id: "transportation", name: "Transportation", prompt: "Name this way to get around", lastNameCounts: false,
        items: [
            "Bicycle | Bike", "Motorcycle | Motorbike", "Helicopter | Chopper", "Hot air balloon | Balloon", "Submarine | Sub", "Canoe", "Kayak", "Gondola", "Sailboat | Sailing boat | Yacht",
            "Cruise ship | Ship", "Ferry", "Hovercraft", "Jet ski | Personal watercraft @ Personal watercraft", "Tram | Streetcar | Trolley", "Monorail", "Steam locomotive | Steam train | Train", "Cable car | Aerial tramway | Gondola lift @ Aerial tramway", "Segway",
            "Skateboard", "Unicycle", "Tricycle", "Rickshaw | Tuk tuk | Auto rickshaw @ Auto rickshaw", "Double-decker bus | Bus", "School bus | Bus",
            "Pickup truck | Truck | Pickup", "Fire engine | Fire truck", "Ambulance", "Tractor", "Forklift", "Bulldozer", "Tank", "Snowmobile", "Dog sled | Sled",
            "Airship | Blimp | Zeppelin", "Space Shuttle | Shuttle", "Concorde", "Glider @ Glider (sailplane)", "Golf cart | Golf buggy", "Go-kart | Kart", "Roller skates | Skates", "Quad bike | ATV | Four wheeler @ All-terrain vehicle",
        ],
    },
];
