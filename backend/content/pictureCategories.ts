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
    kind?: "closeup";           // the photo starts zoomed in. Leave it out for a normal photo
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
            "Acoustic guitar | Guitar | Classical guitar @ Classical guitar", "Piano | Grand piano", "Violin | Fiddle", "Cello", "Harp", "Flute @ Western concert flute", "Clarinet", "Saxophone | Sax", "Trumpet", "Trombone",
            "Tuba", "French horn | Horn", "Snare drum | Drum | Snare", "Xylophone", "Harmonica", "Accordion", "Bagpipes", "Ukulele",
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
    {
        id: "desserts", name: "Desserts", prompt: "Name this sweet treat", lastNameCounts: false,
        items: [
            "Cheesecake", "Apple pie", "Cupcake", "Brownie @ Chocolate brownie", "Doughnut | Donut", "Ice cream cone | Ice cream @ Ice cream cone", "Macaron | Macaroon", "Crème brûlée",
            "Banana split", "Sundae | Ice cream sundae", "Chocolate chip cookie | Cookie", "Gingerbread man | Gingerbread", "Éclair | Chocolate eclair", "Cannoli", "Panna cotta",
            "Key lime pie", "Pumpkin pie", "Lemon meringue pie", "Carrot cake", "Black Forest cake | Black Forest gateau @ Black Forest gateau", "Wedding cake", "Swiss roll | Jelly roll",
            "Trifle", "Profiterole | Cream puff", "Crêpe", "Waffle", "Pancake", "S'more", "Candy apple | Toffee apple | Caramel apple", "Cotton candy | Candy floss | Fairy floss",
            "Popsicle | Ice lolly | Ice pop @ Ice pop", "Fruitcake | Fruit cake", "Meringue", "Bundt cake", "Jell-O | Jelly | Gelatin @ Gelatin dessert", "Madeleine @ Madeleine (cake)",
            "Soufflé", "Flan | Creme caramel @ Crème caramel", "Fortune cookie", "Marshmallow", "Pecan pie", "Christmas pudding | Plum pudding", "Chocolate mousse | Mousse @ Mousse",
            "Lollipop | Sucker",
        ],
    },
    {
        id: "sports-equipment", name: "Sports Equipment", prompt: "Name this piece of equipment", lastNameCounts: false,
        items: [
            "Baseball bat | Bat", "Baseball @ Baseball (ball)", "Squash racket | Racket | Racquet | Tennis racket @ Racket (sports equipment)", "Tennis ball", "Golf ball",
            "Soccer ball | Football @ Ball (association football)", "Football | American football @ Ball (gridiron football)", "Basketball @ Basketball (ball)",
            "Volleyball @ Volleyball (ball)", "Rugby ball", "Hockey puck | Puck", "Shuttlecock | Birdie", "Boxing gloves @ Boxing glove", "Punching bag | Punch bag | Heavy bag",
            "Dumbbell | Weight", "Barbell | Weights", "Kettlebell", "Treadmill", "Surfboard", "Ice skates | Skates @ Ice skate", "Dartboard | Darts @ Darts",
            "Ping pong paddle | Table tennis bat | Table tennis paddle | Table tennis racket @ Table tennis racket", "Football helmet | Helmet @ Football helmet", "Cricket ball",
            "Discus @ Discus throw", "Bow and arrow | Bow @ Bow and arrow", "Balance beam", "Pommel horse", "Parallel bars", "Trampoline", "Snorkel @ Snorkel (swimming)",
            "Jump rope | Skipping rope @ Jump rope", "Whistle", "Stopwatch", "Exercise ball | Yoga ball | Stability ball", "Pool cue | Cue | Cue stick @ Cue stick",
            "Fishing rod | Fishing pole", "Exercise bike | Stationary bike | Spin bike @ Stationary bicycle", "Rowing machine | Rower @ Indoor rower", "Hurdle @ Hurdling",
            "Shin guards | Shin pads @ Shin guard",
        ],
    },
    {
        id: "toys-games", name: "Toys & Games", prompt: "Name this toy or game", lastNameCounts: false,
        items: [
            "Teddy bear", "Rubik's Cube", "Yo-yo", "Slinky", "Hula hoop", "Kite", "Jigsaw puzzle | Jigsaw | Puzzle", "Spinning top | Top", "Dollhouse | Doll's house", "Rocking horse",
            "Marbles @ Marble (toy)", "Jack-in-the-box", "Mr. Potato Head | Potato Head", "Nerf gun | Nerf blaster | Nerf @ Nerf Blaster",
            "Water gun | Squirt gun | Water pistol | Super Soaker", "Pogo stick", "Russian doll | Nesting doll | Matryoshka @ Matryoshka doll", "Dominoes @ Dominoes", "Chess",
            "Checkers | Draughts", "Scrabble", "Twister @ Twister (game)", "Playing cards | Cards | Deck of cards @ Playing card", "Dice | Die @ Dice", "Whoopee cushion", "Fidget spinner",
            "Rubber duck", "Toy soldier | Army men @ Army men", "View-Master", "Magic 8 Ball", "Bubbles | Soap bubble @ Soap bubble", "Balloon", "Piñata", "Pinwheel @ Pinwheel (toy)",
            "Paper airplane | Paper plane | Paper aeroplane @ Paper plane", "Sandbox | Sandpit @ Sandpit", "Backgammon", "Mahjong", "Snow globe",
            "Tic-tac-toe | Noughts and crosses | Xs and Os @ Tic-tac-toe", "Foosball | Table football @ Table football", "Pinball | Pinball machine @ Pinball", "Slingshot | Catapult",
            "Boomerang",
        ],
    },
    {
        id: "clothing", name: "Clothing & Accessories", prompt: "What would you be wearing or carrying?", lastNameCounts: false,
        items: [
            "Jeans | Denims", "Necktie | Tie", "Bow tie", "Kimono", "Scarf", "Gloves @ Glove", "Socks @ Sock", "Umbrella", "Handbag | Purse", "Backpack | Rucksack", "Belt @ Belt (clothing)",
            "Suspenders | Braces", "Sunglasses | Shades", "Glasses | Eyeglasses | Spectacles", "Watch | Wristwatch", "Earrings @ Earring", "Necklace", "Bracelet", "Crown @ Crown (headgear)",
            "Tiara | Crown", "Top hat", "Fedora", "Baseball cap | Cap", "Cowboy hat | Stetson", "Sombrero", "Beret", "Beanie | Knit cap | Bobble hat | Woolly hat | Toque @ Knit cap",
            "Bowler hat | Bowler | Derby", "Fez @ Fez (hat)", "Turban", "High heels | Heels | Stilettos @ High-heeled shoe", "Flip-flops | Thongs | Sandals", "Sandals @ Sandal",
            "Cowboy boots @ Cowboy boot", "Slippers @ Slipper", "Clogs @ Clog", "Rain boots | Wellies | Wellington boots | Gumboots @ Wellington boot",
            "Sneakers | Trainers | Running shoes | Tennis shoes @ Sneakers", "Cufflinks @ Cufflink", "Wallet | Billfold", "Bikini", "Wedding dress | Bridal gown",
            "Bathrobe | Robe | Dressing gown", "Hawaiian shirt | Aloha shirt @ Aloha shirt", "Ballet shoes | Ballet slippers | Pointe shoes @ Pointe shoe",
        ],
    },
    {
        id: "flowers", name: "Flowers", prompt: "Name this flower or plant", lastNameCounts: false,
        items: [
            "Rose @ Garden roses", "Tulip", "Sunflower @ Common sunflower", "Daisy @ Leucanthemum vulgare", "Daffodil | Narcissus @ Narcissus pseudonarcissus",
            "Orchid | Moth orchid @ Phalaenopsis", "Lily @ Lilium", "Carnation @ Dianthus caryophyllus", "Lavender @ Lavandula", "Poppy @ Papaver rhoeas", "Hibiscus", "Iris @ Iris (plant)",
            "Hydrangea @ Hydrangea macrophylla", "Peony", "Marigold @ Tagetes erecta", "Chrysanthemum | Mum", "Dandelion @ Taraxacum", "Lotus @ Nelumbo nucifera",
            "Water lily | Lily pad @ Nymphaea", "Snapdragon @ Antirrhinum majus", "Petunia", "Pansy", "Dahlia", "Zinnia", "Crocus", "Snowdrop @ Galanthus nivalis",
            "Bluebell @ Hyacinthoides non-scripta", "Lilac @ Syringa vulgaris", "Magnolia", "Cherry blossom | Sakura", "Bird of paradise @ Strelitzia reginae", "Venus flytrap",
            "Thistle | Milk thistle @ Silybum marianum", "Fuchsia", "Morning glory @ Ipomoea purpurea", "Forget-me-not @ Myosotis", "Poinsettia", "Wisteria", "Lily of the valley",
            "Primrose @ Primula vulgaris", "Edelweiss @ Leontopodium nivale", "Gerbera | Gerbera daisy", "Bougainvillea", "Corpse flower | Titan arum @ Amorphophallus titanum",
        ],
    },
    {
        id: "history-makers", name: "History Makers", prompt: "Name this famous figure", lastNameCounts: true,
        items: [
            "Albert Einstein", "Martin Luther King | MLK | Martin Luther King Jr @ Martin Luther King Jr.", "Mahatma Gandhi", "Nelson Mandela", "Winston Churchill",
            "Queen Elizabeth | Queen Elizabeth II | Elizabeth II | The Queen @ Elizabeth II", "Princess Diana | Lady Di | Diana Spencer | Princess of Wales @ Diana, Princess of Wales",
            "Marie Curie", "Charles Darwin", "Isaac Newton", "William Shakespeare", "Wolfgang Amadeus Mozart", "Ludwig van Beethoven", "Napoleon Bonaparte | Napoleon @ Napoleon",
            "Queen Victoria", "King Henry | Henry VIII | King Henry VIII | Henry the Eighth @ Henry VIII", "Rosa Parks", "Harriet Tubman", "Frederick Douglass", "Amelia Earhart",
            "Neil Armstrong", "Thomas Edison", "Nikola Tesla", "Walt Disney", "Charlie Chaplin", "Anne Frank", "Mother Teresa", "Che Guevara | Che", "Fidel Castro", "Vladimir Lenin",
            "Karl Marx", "Sigmund Freud", "Mark Twain | Samuel Clemens", "Edgar Allan Poe", "Pablo Picasso", "Vincent van Gogh | Van Gogh", "Frida Kahlo", "Salvador Dalí",
            "Benjamin Franklin | Ben Franklin", "Steve Jobs", "Stephen Hawking", "Marilyn Monroe", "Margaret Thatcher", "Eleanor Roosevelt", "Ruth Bader Ginsburg | RBG",
        ],
    },
    {
        id: "technology", name: "Technology", prompt: "Name this piece of tech", lastNameCounts: false,
        items: [
            "Laptop | Notebook computer", "Smartphone | Phone | Cell phone | Mobile phone | iPhone", "Keyboard | Computer keyboard @ Computer keyboard",
            "Mouse | Computer mouse @ Computer mouse", "Printer @ Printer (computing)", "Webcam", "Headphones", "Microphone | Mic",
            "USB stick | Flash drive | USB drive | Thumb drive | Memory stick @ USB flash drive", "Hard drive | Hard disk | Hard disk drive @ Hard disk drive",
            "CD | Compact disc | Disc | DVD @ Optical disc", "Floppy disk | Diskette", "Cassette tape | Cassette | Tape @ Cassette tape",
            "Vinyl record | Record | Vinyl | LP @ Phonograph record", "Boombox | Ghetto blaster", "iPod", "Television | TV", "Remote control | Remote | Clicker",
            "Game controller | Controller | Gamepad @ Game controller", "Joystick", "Virtual reality headset | VR headset | VR goggles @ Virtual reality headset",
            "Drone | Quadcopter @ Quadcopter", "Camera", "Camcorder | Video camera", "Typewriter", "Calculator", "Fax machine | Fax", "Rotary phone | Telephone | Phone @ Rotary dial",
            "Payphone | Phone booth | Pay phone @ Payphone", "Pager | Beeper", "Walkie-talkie | Two-way radio", "Radio @ Radio receiver", "Speaker | Loudspeaker @ Loudspeaker",
            "Router | Wifi router | Modem @ Wireless router", "Robot vacuum | Roomba | Robot vacuum cleaner @ Robotic vacuum cleaner", "Light bulb | Bulb @ Incandescent light bulb",
            "Battery @ AA battery", "Solar panel", "Wind turbine | Windmill", "Microscope @ Optical microscope", "Barcode", "QR code",
            "ATM | Cash machine | Cashpoint @ Automated teller machine", "Cash register | Till",
        ],
    },
    {
        id: "around-the-house", name: "Around the House", prompt: "Name this household item", lastNameCounts: false,
        items: [
            "Toothbrush", "Toothpaste", "Toilet", "Toilet paper | Loo roll | Toilet roll", "Plunger", "Bathtub | Bath | Tub", "Soap | Bar of soap", "Comb", "Hair dryer | Blow dryer",
            "Razor", "Nail clippers @ Nail clipper", "Tweezers", "Q-tips | Cotton swab | Cotton bud | Cotton buds @ Cotton swab", "Scissors", "Stapler", "Paper clip",
            "Rubber band | Elastic band", "Safety pin", "Thumbtack | Drawing pin | Push pin | Tack @ Drawing pin", "Clothespin | Clothes peg | Peg", "Candle", "Matches | Match @ Match",
            "Lighter", "Flashlight | Torch", "Padlock | Lock | Lock and key", "Swiss Army knife | Pocket knife | Penknife", "Magnifying glass", "Pencil sharpener | Sharpener",
            "Eraser | Rubber", "Pen | Ballpoint pen | Biro @ Ballpoint pen", "Crayons @ Crayon", "Iron | Clothes iron @ Clothes iron", "Vacuum cleaner | Vacuum | Hoover",
            "Clothes hanger | Coat hanger | Hanger", "Buttons @ Button", "Zipper | Zip", "Thimble", "Binder clip | Bulldog clip", "Alarm clock | Clock", "Sponge @ Sponge (tool)",
            "Hourglass | Sand timer | Egg timer", "Mousetrap | Mouse trap", "Band-Aid | Plaster | Bandage @ Adhesive bandage", "Smoke detector | Smoke alarm", "Washing machine | Washer",
        ],
    },
    {
        id: "zoomed-in", name: "Zoomed In", prompt: "It starts very close. What is it?", lastNameCounts: false, kind: "closeup",
        items: [
            "Strawberry", "Pineapple", "Zebra", "Tiger", "Leopard", "Peacock | Peafowl @ Indian peafowl", "Golf ball", "Basketball @ Basketball (ball)", "Tennis ball", "Honeycomb",
            "Sunflower @ Common sunflower", "Raspberry", "Corn | Corn on the cob @ Corn on the cob", "Brick | Bricks | Brick wall", "Dice | Die @ Dice", "Zipper", "Pine cone | Pinecone @ Conifer cone", "Cactus @ Echinocactus grusonii", "Snowflake",
            "Waffle", "Pretzel", "Coin | Penny @ Penny (United States coin)", "Banknote | Dollar bill | Money | Dollar @ United States one-dollar bill", "Spider web | Web | Spider", "Chameleon @ Panther chameleon", "Ladybug | Ladybird @ Coccinella septempunctata", "Butterfly @ Monarch butterfly", "Eye | Human eye @ Human eye",
            "Fingerprint", "Keyboard | Computer keyboard @ Computer keyboard", "Coral @ Brain coral", "Giraffe", "Watermelon", "Pomegranate", "Clock | Watch @ Clock face", "Tire @ Tire", "Match | Matchstick | Matches @ Match", "Artichoke", "Lychee", "Crocodile | Alligator @ Nile crocodile", "Sushi",
        ],
    },
    {
        id: "famous-art", name: "Famous Art", prompt: "Name this work of art", lastNameCounts: false,
        items: [
            "Mona Lisa", "The Starry Night", "The Scream", "Girl with a Pearl Earring", "The Last Supper @ The Last Supper (Leonardo)", "American Gothic", "The Birth of Venus", "The Creation of Adam", "The Great Wave off Kanagawa | The Great Wave", "Whistler's Mother", "Sunflowers @ Sunflowers (Van Gogh series)", "Water Lilies @ Water Lilies (Monet series)",
            "The Kiss @ The Kiss (Klimt)", "The Night Watch", "Las Meninas", "David | Michelangelo's David @ David (Michelangelo)", "The Thinker", "Venus de Milo", "Café Terrace at Night", "Washington Crossing the Delaware @ Washington Crossing the Delaware (1851 painting)", "Liberty Leading the People", "The Swing @ The Swing (Fragonard)", "Luncheon of the Boating Party",
            "A Sunday Afternoon on the Island of La Grande Jatte | Sunday Afternoon | La Grande Jatte | Sunday in the Park", "The Garden of Earthly Delights", "Wanderer above the Sea of Fog", "Dogs Playing Poker", "The Milkmaid @ The Milkmaid (Vermeer)", "The School of Athens", "Pietà @ Pietà (Michelangelo)", "The Little Mermaid @ The Little Mermaid (statue)", "Nefertiti | Bust of Nefertiti @ Nefertiti Bust",
            "Terracotta Army | Terracotta Warriors", "Winged Victory | Winged Victory of Samothrace | Nike @ Winged Victory of Samothrace", "Bayeux Tapestry", "The Potato Eaters", "Bedroom in Arles | The Bedroom", "Easter Island heads | Moai | Easter Island @ Moai", "Manneken Pis | Peeing boy", "The Discus Thrower | Discobolus | Discus Thrower @ Discobolus", "Saturn Devouring His Son", "The Gleaners", "Vitruvian Man", "The Tower of Babel @ The Tower of Babel (Bruegel)",
        ],
    },
    {
        id: "space", name: "Space", prompt: "Name this thing from space", lastNameCounts: false,
        items: [
            "Sun", "Moon", "Earth", "Mars", "Jupiter", "Saturn", "Venus", "Mercury @ Mercury (planet)", "Uranus", "Neptune", "Pluto", "Astronaut | Moon landing | Space suit | Spacesuit | Buzz Aldrin", "International Space Station | Space station | ISS", "Space shuttle @ Space Shuttle", "Hubble Space Telescope | Hubble | Space telescope", "Black hole", "Milky Way", "Comet", "Asteroid", "Solar eclipse | Eclipse", "Lunar eclipse | Blood moon",
            "Nebula @ Orion Nebula", "Galaxy | Andromeda Galaxy | Andromeda @ Andromeda Galaxy", "Rocket | Saturn V @ Saturn V", "Lunar rover | Moon buggy @ Lunar Roving Vehicle", "Mars rover | Rover | Curiosity @ Curiosity (rover)", "Satellite @ Sputnik 1", "Meteor | Meteor shower | Shooting star | Shooting stars @ Perseids", "Crater | Meteor crater @ Meteor Crater", "Northern lights | Aurora | Aurora borealis @ Aurora", "Telescope",
            "Big Dipper | The Plough | Ursa Major", "Launch pad | Launchpad @ Launch pad", "Meteorite", "James Webb Space Telescope | James Webb | Webb telescope", "Sunspot | Sunspots @ Sunspot",
        ],
    },
    {
        id: "wild-weather", name: "Weather & Nature", prompt: "Name this weather or natural sight", lastNameCounts: false,
        items: [
            "Tornado", "Lightning", "Rainbow", "Volcano", "Hurricane | Cyclone | Typhoon @ Tropical cyclone", "Geyser", "Glacier", "Iceberg", "Waterfall", "Avalanche", "Sandstorm | Dust storm @ Dust storm", "Fog | Mist", "Cave | Stalactites | Stalagmites", "Canyon | Grand Canyon", "Desert | Sand dunes | Dunes", "Coral reef | Reef @ Coral reef", "Lava | Volcano | Eruption", "Wildfire | Forest fire @ Wildfire", "Flood", "Icicle | Icicles @ Icicle", "Sand dune | Dune | Desert @ Dune",
            "Swamp | Marsh | Bayou", "Jungle | Rainforest @ Rainforest", "Island", "Beach", "Wave | Waves @ Wind wave", "Sunset", "Hot spring | Geyser", "River", "Lake", "Cliff", "Stalactite | Stalactites | Cave", "Drought", "Whirlpool", "Blizzard | Snowstorm | Snow", "Fossil", "Fjord", "Cloud | Clouds @ Cumulus cloud", 
        ],
    },
    {
        id: "jobs", name: "Jobs", prompt: "Name this job", lastNameCounts: false,
        items: [
            "Firefighter | Fireman", "Police officer | Policeman | Cop | Police", "Chef | Cook", "Dentist", "Nurse | Doctor", "Surgeon | Doctor", "Pilot | Airline pilot @ Aircraft pilot", "Astronaut", "Farmer", "Carpenter", "Plumber", "Electrician", "Welder", "Barber | Hairdresser", "Butcher", "Baker", "Teacher", "Judge", "Soldier | Soldiers | Army", "Photographer", "Waiter | Waitress | Server @ Waiting staff",
            "Janitor | Cleaner | Custodian", "Lifeguard", "Flight attendant | Stewardess", "Blacksmith", "Beekeeper", "Clown", "Ballerina | Ballet dancer | Dancer @ Ballet dancer", "Cowboy", "Fisherman | Sailor", "Miner", "Lumberjack | Logger", "Scuba diver | Diver @ Scuba diving", "Tailor", "Cashier", "Librarian", "Referee @ Referee",
            "Window cleaner | Window washer", "Mechanic @ Auto mechanic", "Construction worker | Builder", "Potter @ Pottery", "Shepherd", "Paramedic", "Barista", "Tattoo artist", "Glassblower @ Glassblowing",
        ],
    },
    {
        id: "drinks", name: "Drinks", prompt: "Name this drink", lastNameCounts: false,
        items: [
            "Coffee", "Tea | Green tea", "Milk", "Orange juice", "Beer", "Red wine | Wine @ Red wine", "Champagne | White wine | Wine | Sparkling wine | Prosecco", "Martini @ Martini (cocktail)", "Margarita", "Mojito", "Piña colada", "Bloody Mary @ Bloody Mary (cocktail)", "Cosmopolitan @ Cosmopolitan (cocktail)", "Whiskey | Whisky | Scotch | Bourbon @ Whisky", "Lemonade", "Hot chocolate | Cocoa", "Milkshake", "Smoothie", "Bubble tea | Boba | Boba tea", "Espresso",
            "Cappuccino | Latte", "Latte | Cappuccino | Flat white", "Iced tea", "Coconut water", "Tomato juice", "Apple cider | Cider | Apple juice", "Eggnog", "Sangria", "Sake", "Old fashioned @ Old fashioned (cocktail)", "Irish coffee", "Mimosa @ Mimosa (cocktail)", "Aperol spritz | Spritz @ Spritz (cocktail)", "Matcha | Green tea", "Water @ Drinking water", "Vodka", "Carrot juice", "Root beer | Beer | Stout", "Coca-Cola | Coke | Cola @ Coca-Cola",
            "Moscow mule", "Tequila sunrise", "Gin and tonic", "Mulled wine", "Absinthe", "White Russian @ White Russian (cocktail)",
        ],
    },
    {
        id: "holidays", name: "Holidays & Parties", prompt: "Name this holiday or party item", lastNameCounts: false,
        items: [
            "Christmas tree", "Santa Claus | Santa", "Snowman", "Candy cane", "Gingerbread house | Gingerbread @ Gingerbread house", "Reindeer | Caribou", "Wreath", "Christmas stocking | Stocking @ Christmas stocking", "Nutcracker", "Menorah | Hanukkah menorah @ Hanukkah menorah", "Dreidel", "Jack-o'-lantern | Pumpkin @ Jack-o'-lantern", "Easter egg | Easter eggs @ Easter egg", "Easter Bunny | Chocolate bunny",
            "Fireworks", "Piñata", "Birthday cake", "Balloon | Balloons @ Balloon", "Party hat", "Confetti", "Wedding cake", "Wedding dress | Bride | Wedding gown", "Engagement ring | Ring @ Engagement ring", "Shamrock | Clover | Three-leaf clover", "Turkey | Thanksgiving turkey | Roast turkey @ Turkey as food", "Poinsettia", "Sleigh | Sled @ Sleigh", "Candle", "Gift | Present @ Gift",
            "Chinese dragon | Dragon dance @ Dragon dance", "Red envelope", "Paper lantern | Lantern @ Paper lantern", "Sugar skull | Calavera @ Calavera", "Trick-or-treating | Trick or treat | Trick-or-treater | Halloween costume", "Scarecrow", "Sparkler", "Disco ball | Mirror ball", "Nativity scene | Nativity", "Valentine's card | Valentine | Valentine's Day @ Valentine's Day", "Witch | Wicked Witch | Witch hat | Witch's hat @ Witch hat", "Elf @ Christmas elf",
        ],
    },
];
