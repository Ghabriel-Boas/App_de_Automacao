import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: { 
    flex: 1,
    padding: 20, 
    backgroundColor: '#f4f4f9', 
    alignItems: 'center' 
},
  title: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    marginBottom: 20, 
    marginTop: 40, 
    textAlign: 'center' 
},
  
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  card: {
    width: 80,
    height: 80,
    margin: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },

  on: { 
    backgroundColor: '#4CAF50' 
},

  off: { 
    backgroundColor: '#E0E0E0' 

  },

  cardText: { 
    color: '#fff', 
    fontWeight: 'bold', 
    fontSize: 12, 
    textAlign: 'center' 
},

  statusText: { 
    color: '#fff', 
    fontSize: 10, 
    marginTop: 4 
},
});